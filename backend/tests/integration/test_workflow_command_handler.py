"""Workflow command handler spine: authorization, separation, concurrency.

Drives the reject-by-default handler over the in-memory adapters and asserts the
docs/04 security/separation contract: ownership scope (WF-T03), no auto-approval
from the machine side (WF-T04), idempotent replay (WF-T08) and that a broad
technical role cannot force a decision (WF-T20).
"""

import datetime
import unittest

from app.core.auth import Actor, AuthorizationError, Role
from app.modules.workflow.adapters.in_memory_application_repository import (
    InMemoryApplicationRepository,
    InMemoryIdempotencyStore,
)
from app.modules.workflow.application.command_handler import WorkflowCommandHandler
from app.modules.workflow.commands import (
    ApplyReviewDecision,
    CreateApplication,
    FinalizeValidation,
    StartValidation,
    SubmitApplication,
)
from app.modules.workflow.errors import (
    GuardBlockedError,
    IdempotencyConflictError,
    InvalidTransitionError,
    StaleVersionError,
)
from app.modules.workflow.models import ApplicationStatus, ReviewDecision

_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)

_STUDENT = Actor("stu-1", Role.STUDENT)
_OTHER_STUDENT = Actor("stu-2", Role.STUDENT)
_COORD = Actor("coord-1", Role.COORDINATOR)
_AUTHORITY = Actor("dec-1", Role.COMMISSION_DECISION_AUTHORITY)
_ADMIN = Actor("adm-1", Role.SYSTEM_ADMIN)


def _handler() -> WorkflowCommandHandler:
    return WorkflowCommandHandler(
        InMemoryApplicationRepository(), InMemoryIdempotencyStore(), lambda: _NOW
    )


def _create(h: WorkflowCommandHandler, app_id: str = "app-1") -> None:
    h.handle(
        CreateApplication(
            _STUDENT, f"c:{app_id}", app_id, internship_type="SUMMER", organization_name="ACME"
        )
    )


def _to_review_pending(h: WorkflowCommandHandler, app_id: str = "app-1") -> int:
    """Drive create -> submit -> validate -> finalize; return current version."""
    _create(h, app_id)
    h.handle(SubmitApplication(_STUDENT, f"s:{app_id}", app_id, expected_version=1))
    h.handle(StartValidation(_COORD, f"sv:{app_id}", app_id, expected_version=2))
    h.handle(FinalizeValidation(_COORD, f"fv:{app_id}", app_id, expected_version=3))
    return 4


class HappyPathTest(unittest.TestCase):
    def test_full_spine_to_approved(self) -> None:
        h = _handler()
        version = _to_review_pending(h)
        result = h.handle(
            ApplyReviewDecision(
                _AUTHORITY, "d:app-1", "app-1", version, "rev-1", ReviewDecision.APPROVE, "uygun"
            )
        )
        app = result.application
        self.assertIs(app.status, ApplicationStatus.APPROVED)
        self.assertEqual(app.version, 5)
        self.assertEqual(len(app.reviews), 1)
        review = app.reviews[0]
        self.assertEqual(review.decided_by, "dec-1")
        self.assertEqual(review.application_version, 4)  # the reviewed version
        self.assertEqual(app.submitted_at, _NOW)

    def test_request_revision_targets_revision_required(self) -> None:
        h = _handler()
        version = _to_review_pending(h)
        result = h.handle(
            ApplyReviewDecision(
                _AUTHORITY,
                "d:app-1",
                "app-1",
                version,
                "rev-1",
                ReviewDecision.REQUEST_REVISION,
                "telefon eksik",
            )
        )
        self.assertIs(result.application.status, ApplicationStatus.REVISION_REQUIRED)


class SeparationTest(unittest.TestCase):
    """WF-T04: reaching REVIEW_PENDING never auto-approves."""

    def test_finalize_validation_stops_at_review_pending(self) -> None:
        h = _handler()
        _to_review_pending(h)
        app = h._repo.get("app-1")  # type: ignore[attr-defined]
        assert app is not None
        self.assertIs(app.status, ApplicationStatus.REVIEW_PENDING)
        self.assertEqual(len(app.reviews), 0)


class OwnershipScopeTest(unittest.TestCase):
    """WF-T03: a student cannot act on another student's application."""

    def test_other_student_submit_is_forbidden_and_no_mutation(self) -> None:
        h = _handler()
        _create(h)
        with self.assertRaises(AuthorizationError):
            h.handle(SubmitApplication(_OTHER_STUDENT, "x", "app-1", expected_version=1))
        app = h._repo.get("app-1")  # type: ignore[attr-defined]
        assert app is not None
        self.assertIs(app.status, ApplicationStatus.DRAFT)
        self.assertEqual(app.version, 1)

    def test_missing_application_is_safe_denial(self) -> None:
        h = _handler()
        with self.assertRaises(AuthorizationError):
            h.handle(SubmitApplication(_STUDENT, "x", "absent", expected_version=1))


class PrivilegeTest(unittest.TestCase):
    """WF-T20: a broad technical role cannot force a decision or a submit."""

    def test_admin_cannot_apply_decision(self) -> None:
        h = _handler()
        version = _to_review_pending(h)
        with self.assertRaises(AuthorizationError):
            h.handle(
                ApplyReviewDecision(
                    _ADMIN, "d", "app-1", version, "rev-1", ReviewDecision.APPROVE, "x"
                )
            )
        app = h._repo.get("app-1")  # type: ignore[attr-defined]
        assert app is not None
        self.assertIs(app.status, ApplicationStatus.REVIEW_PENDING)

    def test_admin_cannot_submit(self) -> None:
        h = _handler()
        _create(h)
        with self.assertRaises(AuthorizationError):
            h.handle(SubmitApplication(_ADMIN, "x", "app-1", expected_version=1))


class IdempotencyTest(unittest.TestCase):
    """WF-T08: same command replays to one logical transition."""

    def test_replay_same_payload_returns_stored_result(self) -> None:
        h = _handler()
        _create(h)
        first = h.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        second = h.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        self.assertFalse(first.replayed)
        self.assertTrue(second.replayed)
        self.assertEqual(second.application.version, 2)  # not incremented twice

    def test_same_key_different_payload_conflicts(self) -> None:
        h = _handler()
        _create(h)
        h.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        with self.assertRaises(IdempotencyConflictError):
            h.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=999))


class ConcurrencyAndGuardTest(unittest.TestCase):
    def test_stale_expected_version_rejected(self) -> None:
        h = _handler()
        _create(h)
        with self.assertRaises(StaleVersionError):
            h.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=99))

    def test_double_submit_is_invalid_transition(self) -> None:
        h = _handler()
        _create(h)
        h.handle(SubmitApplication(_STUDENT, "s1", "app-1", expected_version=1))
        with self.assertRaises(InvalidTransitionError):
            h.handle(SubmitApplication(_STUDENT, "s2", "app-1", expected_version=2))

    def test_submit_missing_fields_blocked(self) -> None:
        h = _handler()
        h.handle(CreateApplication(_STUDENT, "c2", "app-2"))  # no required fields
        with self.assertRaises(GuardBlockedError) as ctx:
            h.handle(SubmitApplication(_STUDENT, "s2", "app-2", expected_version=1))
        self.assertEqual(ctx.exception.code, "MISSING_FIELDS")


if __name__ == "__main__":
    unittest.main()
