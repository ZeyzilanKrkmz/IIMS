"""Read authorization: owner OR assigned (Q-02 Option A, ADR-0006).

Covers the pure guard ``check_read_access`` and the ``ApplicationQueryService`` that
resolves assignment from a provider and passes it to the guard. Every denial is the
same generic ``AuthorizationError`` so a read never leaks whether an application
exists, whose it is, or who is assigned.
"""

from __future__ import annotations

import datetime
import unittest

from app.core.auth import Actor, AuthorizationError, Role
from app.modules.workflow.adapters.demo_assignment_provider import DemoAssignmentProvider
from app.modules.workflow.application.query_service import ApplicationQueryService
from app.modules.workflow.guards import check_read_access
from app.modules.workflow.models import Application, ApplicationStatus

_NOW = datetime.datetime(2027, 1, 1, tzinfo=datetime.UTC)


def _app(application_id: str = "app-1", owner_id: str = "stu-1") -> Application:
    return Application(
        application_id=application_id,
        owner_id=owner_id,
        status=ApplicationStatus.DRAFT,
        version=1,
        created_at=_NOW,
    )


class CheckReadAccessTest(unittest.TestCase):
    """The pure guard decision (no I/O); ``assigned`` is supplied by the caller."""

    def test_owner_reads_own_application(self) -> None:
        owner = Actor("stu-1", Role.STUDENT)
        check_read_access(owner, _app(owner_id="stu-1"))  # no raise

    def test_non_owner_student_is_denied(self) -> None:
        other = Actor("stu-2", Role.STUDENT)
        with self.assertRaises(AuthorizationError):
            check_read_access(other, _app(owner_id="stu-1"))

    def test_assigned_coordinator_reads_when_assigned(self) -> None:
        coordinator = Actor("coord-1", Role.COORDINATOR)
        check_read_access(coordinator, _app(), assigned=True)  # no raise

    def test_coordinator_without_assignment_is_denied(self) -> None:
        # Holds APPLICATION_READ_ASSIGNED but no assignment: role alone never reads.
        coordinator = Actor("coord-1", Role.COORDINATOR)
        with self.assertRaises(AuthorizationError):
            check_read_access(coordinator, _app(), assigned=False)

    def test_student_assigned_flag_does_not_grant_read(self) -> None:
        # A STUDENT lacks APPLICATION_READ_ASSIGNED, so even assigned=True is denied;
        # the owner branch is the only read a student ever gets.
        other = Actor("stu-2", Role.STUDENT)
        with self.assertRaises(AuthorizationError):
            check_read_access(other, _app(owner_id="stu-1"), assigned=True)

    def test_system_admin_is_denied_even_if_assigned(self) -> None:
        # SYSTEM_ADMIN holds no read permission at all (D4: broad technical role is
        # not data access). An assignment flag cannot manufacture one.
        admin = Actor("adm-1", Role.SYSTEM_ADMIN)
        with self.assertRaises(AuthorizationError):
            check_read_access(admin, _app(), assigned=True)

    def test_missing_application_is_denied(self) -> None:
        owner = Actor("stu-1", Role.STUDENT)
        with self.assertRaises(AuthorizationError):
            check_read_access(owner, None)


class _FakeRepo:
    def __init__(self, app: Application | None) -> None:
        self._app = app

    def get(self, application_id: str) -> Application | None:
        return self._app


class ApplicationQueryServiceReadTest(unittest.TestCase):
    """The service resolves assignment from the provider and applies the guard."""

    def test_owner_reads_without_any_assignment(self) -> None:
        service = ApplicationQueryService(
            _FakeRepo(_app(owner_id="stu-1")), DemoAssignmentProvider()
        )
        result = service.get_for_actor(Actor("stu-1", Role.STUDENT), "app-1")
        self.assertEqual(result.application_id, "app-1")

    def test_assigned_coordinator_reads(self) -> None:
        assignments = DemoAssignmentProvider()
        assignments.assign("coord-1", "app-1")
        service = ApplicationQueryService(_FakeRepo(_app()), assignments)
        result = service.get_for_actor(Actor("coord-1", Role.COORDINATOR), "app-1")
        self.assertEqual(result.owner_id, "stu-1")

    def test_unassigned_coordinator_is_denied(self) -> None:
        service = ApplicationQueryService(_FakeRepo(_app()), DemoAssignmentProvider())
        with self.assertRaises(AuthorizationError):
            service.get_for_actor(Actor("coord-1", Role.COORDINATOR), "app-1")

    def test_assignment_is_actor_and_application_specific(self) -> None:
        # coord-1 assigned to app-1 must not read app-2 or let coord-2 read app-1.
        assignments = DemoAssignmentProvider()
        assignments.assign("coord-1", "app-1")
        other_app = ApplicationQueryService(_FakeRepo(_app("app-2")), assignments)
        with self.assertRaises(AuthorizationError):
            other_app.get_for_actor(Actor("coord-1", Role.COORDINATOR), "app-2")
        other_actor = ApplicationQueryService(_FakeRepo(_app("app-1")), assignments)
        with self.assertRaises(AuthorizationError):
            other_actor.get_for_actor(Actor("coord-2", Role.COORDINATOR), "app-1")

    def test_missing_application_is_denied_without_provider_lookup(self) -> None:
        # A missing application denies before any assignment lookup, so assignment
        # existence cannot be probed through a non-existent id.
        class _ExplodingProvider:
            def is_assigned(self, actor_id: str, application_id: str) -> bool:
                raise AssertionError("provider must not be consulted for a missing app")

        service = ApplicationQueryService(_FakeRepo(None), _ExplodingProvider())
        with self.assertRaises(AuthorizationError):
            service.get_for_actor(Actor("coord-1", Role.COORDINATOR), "ghost")


if __name__ == "__main__":
    unittest.main()
