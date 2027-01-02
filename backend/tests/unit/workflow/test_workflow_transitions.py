"""Reject-by-default transition resolver (workflow.transitions)."""

import unittest

from app.core.auth import Actor, Role
from app.modules.workflow.commands import (
    ApplyReviewDecision,
    FinalizeValidation,
    StartValidation,
    SubmitApplication,
)
from app.modules.workflow.errors import InvalidTransitionError
from app.modules.workflow.models import ApplicationStatus, ReviewDecision
from app.modules.workflow.transitions import resolve_transition

_STUDENT = Actor("stu-1", Role.STUDENT)
_COORD = Actor("coord-1", Role.COORDINATOR)
_AUTH = Actor("dec-1", Role.COMMISSION_DECISION_AUTHORITY)


def _submit() -> SubmitApplication:
    return SubmitApplication(_STUDENT, "k", "app-1", expected_version=1)


def _decision(decision: ReviewDecision) -> ApplyReviewDecision:
    return ApplyReviewDecision(_AUTH, "k", "app-1", 1, "rev-1", decision, "reason")


class ResolveTransitionTest(unittest.TestCase):
    def test_submit_from_draft(self) -> None:
        self.assertIs(
            resolve_transition(ApplicationStatus.DRAFT, _submit()),
            ApplicationStatus.SUBMITTED,
        )

    def test_submit_from_wrong_state_rejected(self) -> None:
        with self.assertRaises(InvalidTransitionError):
            resolve_transition(ApplicationStatus.APPROVED, _submit())

    def test_validation_chain(self) -> None:
        start = StartValidation(_COORD, "k", "app-1", 1)
        final = FinalizeValidation(_COORD, "k", "app-1", 1)
        self.assertIs(
            resolve_transition(ApplicationStatus.SUBMITTED, start),
            ApplicationStatus.VALIDATING,
        )
        self.assertIs(
            resolve_transition(ApplicationStatus.VALIDATING, final),
            ApplicationStatus.REVIEW_PENDING,
        )

    def test_decision_targets(self) -> None:
        cases = {
            ReviewDecision.APPROVE: ApplicationStatus.APPROVED,
            ReviewDecision.REJECT: ApplicationStatus.REJECTED,
            ReviewDecision.REQUEST_REVISION: ApplicationStatus.REVISION_REQUIRED,
        }
        for decision, expected in cases.items():
            self.assertIs(
                resolve_transition(ApplicationStatus.REVIEW_PENDING, _decision(decision)),
                expected,
            )

    def test_decision_only_from_review_pending(self) -> None:
        with self.assertRaises(InvalidTransitionError):
            resolve_transition(ApplicationStatus.DRAFT, _decision(ReviewDecision.APPROVE))


if __name__ == "__main__":
    unittest.main()
