"""DEMO identity and the role -> permission catalogue (app.core.auth)."""

import unittest

from app.core.auth import (
    Actor,
    AuthenticationError,
    DemoActorProvider,
    Permission,
    Role,
)


class DemoActorProviderTest(unittest.TestCase):
    def setUp(self) -> None:
        self.provider = DemoActorProvider()

    def test_parses_actor_and_role(self) -> None:
        actor = self.provider.authenticate("stu-1:STUDENT")
        self.assertEqual(actor, Actor("stu-1", Role.STUDENT))

    def test_missing_token_is_auth_required(self) -> None:
        with self.assertRaises(AuthenticationError):
            self.provider.authenticate(None)

    def test_unknown_role_is_auth_required(self) -> None:
        with self.assertRaises(AuthenticationError):
            self.provider.authenticate("x:WIZARD")


class PermissionMapTest(unittest.TestCase):
    def test_student_can_submit_own_but_not_decide(self) -> None:
        student = Actor("stu-1", Role.STUDENT)
        self.assertTrue(student.has_permission(Permission.APPLICATION_SUBMIT_OWN))
        self.assertFalse(student.has_permission(Permission.REVIEW_DECIDE))

    def test_decision_authority_can_decide(self) -> None:
        authority = Actor("dec-1", Role.COMMISSION_DECISION_AUTHORITY)
        self.assertTrue(authority.has_permission(Permission.REVIEW_DECIDE))

    def test_system_admin_has_no_application_or_review_permission(self) -> None:
        admin = Actor("adm-1", Role.SYSTEM_ADMIN)
        self.assertFalse(admin.has_permission(Permission.REVIEW_DECIDE))
        self.assertFalse(admin.has_permission(Permission.APPLICATION_SUBMIT_OWN))
        self.assertFalse(admin.has_permission(Permission.APPLICATION_CREATE))


if __name__ == "__main__":
    unittest.main()
