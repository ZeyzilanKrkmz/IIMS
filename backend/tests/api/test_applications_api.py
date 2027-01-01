"""HTTP contract tests for the workflow API (docs/03 section 10, docs/04 section 10).

These verify the command slice end to end over the default in-memory adapters: the
happy lifecycle to APPROVED, idempotent replay, compare-and-set concurrency, the D4
authorization boundary (identity + permission + object scope), the structural
machine/human separation, and the safe-denial rule that never leaks resource
existence.
"""

from __future__ import annotations

import unittest

from fastapi.testclient import TestClient

from app.main import create_app
from app.modules.workflow.adapters.demo_assignment_provider import DemoAssignmentProvider

STUDENT = "stu-1:STUDENT"
OTHER_STUDENT = "stu-2:STUDENT"
COORDINATOR = "coord-1:COORDINATOR"
DECISION_AUTHORITY = "auth-1:COMMISSION_DECISION_AUTHORITY"
REVIEWER = "rev-1:COMMISSION_REVIEWER"
SYSTEM_ADMIN = "admin-1:SYSTEM_ADMIN"


class WorkflowApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(create_app())

    def _headers(self, actor: str) -> dict[str, str]:
        return {"X-Demo-Actor": actor}

    def _create(
        self,
        application_id: str,
        *,
        actor: str = STUDENT,
        key: str | None = None,
        with_fields: bool = True,
    ):
        body: dict[str, object] = {
            "idempotency_key": key or f"create-{application_id}",
            "application_id": application_id,
        }
        if with_fields:
            body["internship_type"] = "VOLUNTARY"
            body["organization_name"] = "Synthetic Org"
        return self.client.post("/api/v1/applications", json=body, headers=self._headers(actor))

    def _submit(
        self, application_id: str, version: int, *, actor: str = STUDENT, key: str | None = None
    ):
        return self.client.post(
            f"/api/v1/applications/{application_id}/submit",
            json={
                "idempotency_key": key or f"submit-{application_id}",
                "expected_version": version,
            },
            headers=self._headers(actor),
        )

    def _start(
        self, application_id: str, version: int, *, actor: str = COORDINATOR, key: str | None = None
    ):
        return self.client.post(
            f"/api/v1/applications/{application_id}/validation/start",
            json={"idempotency_key": key or f"start-{application_id}", "expected_version": version},
            headers=self._headers(actor),
        )

    def _finalize(
        self, application_id: str, version: int, *, actor: str = COORDINATOR, key: str | None = None
    ):
        return self.client.post(
            f"/api/v1/applications/{application_id}/validation/finalize",
            json={
                "idempotency_key": key or f"finalize-{application_id}",
                "expected_version": version,
            },
            headers=self._headers(actor),
        )

    def _decide(
        self,
        application_id: str,
        version: int,
        decision: str,
        *,
        actor: str = DECISION_AUTHORITY,
        key: str | None = None,
    ):
        return self.client.post(
            f"/api/v1/applications/{application_id}/decision",
            json={
                "idempotency_key": key or f"decide-{application_id}",
                "expected_version": version,
                "review_id": f"rev-{application_id}",
                "decision": decision,
                "reason": "synthetic reason",
            },
            headers=self._headers(actor),
        )

    # --- identity ---------------------------------------------------------

    def test_missing_actor_header_is_401(self):
        response = self.client.post(
            "/api/v1/applications",
            json={"idempotency_key": "k", "application_id": "a1"},
        )
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["detail"]["reason_code"], "AUTH_REQUIRED")

    def test_malformed_actor_header_is_401(self):
        response = self._create("a1", actor="no-role-here")
        self.assertEqual(response.status_code, 401)

    # --- happy path -------------------------------------------------------

    def test_create_returns_201_draft(self):
        response = self._create("app-1")
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["status"], "DRAFT")
        self.assertEqual(body["version"], 1)
        self.assertEqual(body["owner_id"], "stu-1")
        self.assertEqual(body["reviews"], [])

    def test_full_lifecycle_to_approved(self):
        self.assertEqual(self._create("app-2").status_code, 201)
        self.assertEqual(self._submit("app-2", 1).json()["status"], "SUBMITTED")
        self.assertEqual(self._start("app-2", 2).json()["status"], "VALIDATING")
        self.assertEqual(self._finalize("app-2", 3).json()["status"], "REVIEW_PENDING")
        approved = self._decide("app-2", 4, "APPROVE")
        self.assertEqual(approved.status_code, 200)
        body = approved.json()
        self.assertEqual(body["status"], "APPROVED")
        self.assertEqual(body["version"], 5)
        self.assertEqual(len(body["reviews"]), 1)
        self.assertEqual(body["reviews"][0]["decision"], "APPROVE")
        self.assertEqual(body["reviews"][0]["decided_by"], "auth-1")

    # --- idempotency ------------------------------------------------------

    def test_create_is_idempotent_replay_returns_200(self):
        first = self._create("app-3")
        second = self._create("app-3")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["version"], second.json()["version"])

    def test_idempotency_key_reused_with_new_payload_is_409(self):
        self._create("app-4", key="shared-key")
        clash = self._create("app-5", key="shared-key")
        self.assertEqual(clash.status_code, 409)
        self.assertEqual(clash.json()["detail"]["reason_code"], "IDEMPOTENCY_CONFLICT")

    # --- concurrency & transitions ---------------------------------------

    def test_stale_version_is_409(self):
        self._create("app-6")
        self._submit("app-6", 1)  # app now at version 2
        stale = self._start("app-6", 1)  # coordinator still believes version 1
        self.assertEqual(stale.status_code, 409)
        self.assertEqual(stale.json()["detail"]["reason_code"], "STALE_VERSION")

    def test_illegal_transition_is_409(self):
        self._create("app-7")
        self._submit("app-7", 1)  # DRAFT -> SUBMITTED (version 2)
        again = self._submit("app-7", 2, key="submit-app-7-again")  # SUBMIT from SUBMITTED
        self.assertEqual(again.status_code, 409)
        self.assertEqual(again.json()["detail"]["reason_code"], "INVALID_TRANSITION")

    def test_submit_guard_missing_fields_is_409(self):
        self._create("app-8", with_fields=False)
        blocked = self._submit("app-8", 1)
        self.assertEqual(blocked.status_code, 409)
        self.assertEqual(blocked.json()["detail"]["reason_code"], "MISSING_FIELDS")

    def test_duplicate_application_id_is_409(self):
        self._create("app-9")
        clash = self._create("app-9", key="create-app-9-2")
        self.assertEqual(clash.status_code, 409)
        self.assertEqual(clash.json()["detail"]["reason_code"], "ALREADY_EXISTS")

    # --- D4 authorization boundary ---------------------------------------

    def test_create_without_permission_is_403(self):
        response = self._create("app-10", actor=COORDINATOR)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")

    def test_submit_by_non_owner_is_403(self):
        self._create("app-11", actor=STUDENT)
        response = self._submit("app-11", 1, actor=OTHER_STUDENT)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")

    # --- machine/human separation ----------------------------------------

    def test_system_admin_cannot_decide(self):
        # SYSTEM_ADMIN holds no review permission: a broad technical role is not a
        # decision authority (D4). Checked before any state is loaded.
        response = self._decide("anything", 1, "APPROVE", actor=SYSTEM_ADMIN)
        self.assertEqual(response.status_code, 403)

    def test_read_only_reviewer_cannot_decide(self):
        response = self._decide("anything", 1, "APPROVE", actor=REVIEWER)
        self.assertEqual(response.status_code, 403)

    # --- safe denial ------------------------------------------------------

    def test_decision_on_missing_application_is_403_not_404(self):
        # The authority has the permission, so the request reaches the load step;
        # a missing resource must deny with 403, never reveal non-existence as 404.
        response = self._decide("ghost", 1, "APPROVE", actor=DECISION_AUTHORITY)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")

    # --- owner read (GET) -------------------------------------------------

    def _read(self, application_id: str, *, actor: str | None = STUDENT):
        headers = {} if actor is None else self._headers(actor)
        return self.client.get(f"/api/v1/applications/{application_id}", headers=headers)

    def test_owner_reads_own_application(self):
        self._create("app-20", actor=STUDENT)
        response = self._read("app-20", actor=STUDENT)
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["application_id"], "app-20")
        self.assertEqual(body["owner_id"], "stu-1")
        self.assertEqual(body["status"], "DRAFT")
        self.assertEqual(body["version"], 1)

    def test_read_reflects_a_committed_transition(self):
        # The query service shares the command repository, so a read sees writes.
        self._create("app-21", actor=STUDENT)
        self._submit("app-21", 1, actor=STUDENT)
        body = self._read("app-21", actor=STUDENT).json()
        self.assertEqual(body["status"], "SUBMITTED")
        self.assertEqual(body["version"], 2)

    def test_read_by_non_owner_is_403(self):
        self._create("app-22", actor=STUDENT)
        response = self._read("app-22", actor=OTHER_STUDENT)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")

    def test_read_missing_application_is_403_not_404(self):
        # Safe denial: a student holds read permission, so the request reaches the
        # load step; a missing resource denies with 403, never 404.
        response = self._read("ghost", actor=STUDENT)
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")

    def test_read_without_actor_is_401(self):
        response = self._read("app-20", actor=None)
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.json()["detail"]["reason_code"], "AUTH_REQUIRED")

    def test_read_by_role_without_assignment_is_403(self):
        # COORDINATOR holds assigned-read but has NO assignment here; SYSTEM_ADMIN
        # holds no read permission at all. Role alone never grants a read of a
        # student's application (D4, Q-02 Option A). The default DEMO assignment
        # provider is empty, so both are denied - and cannot probe existence either.
        self._create("app-23", actor=STUDENT)
        for actor in (COORDINATOR, SYSTEM_ADMIN):
            response = self._read("app-23", actor=actor)
            self.assertEqual(response.status_code, 403)
            self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")


class AssignedReadApiTest(unittest.TestCase):
    """Assigned read over HTTP (Q-02 Option A, ADR-0006): a seeded DEMO assignment.

    The assignment provider is injected into ``create_app`` so the test can record a
    synthetic assignment; everything else runs over the default in-memory adapters.
    """

    def setUp(self) -> None:
        self.assignments = DemoAssignmentProvider()
        self.client = TestClient(create_app(assignment_provider=self.assignments))

    def _headers(self, actor: str) -> dict[str, str]:
        return {"X-Demo-Actor": actor}

    def _create_owned(self, application_id: str) -> None:
        body = {
            "idempotency_key": f"create-{application_id}",
            "application_id": application_id,
            "internship_type": "VOLUNTARY",
            "organization_name": "Synthetic Org",
        }
        response = self.client.post(
            "/api/v1/applications", json=body, headers=self._headers(STUDENT)
        )
        self.assertEqual(response.status_code, 201)

    def test_assigned_coordinator_reads_application(self):
        self._create_owned("app-30")
        self.assignments.assign("coord-1", "app-30")
        response = self.client.get(
            "/api/v1/applications/app-30", headers=self._headers(COORDINATOR)
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["application_id"], "app-30")
        self.assertEqual(body["owner_id"], "stu-1")

    def test_assigned_commission_authority_reads_application(self):
        self._create_owned("app-31")
        self.assignments.assign("auth-1", "app-31")
        response = self.client.get(
            "/api/v1/applications/app-31", headers=self._headers(DECISION_AUTHORITY)
        )
        self.assertEqual(response.status_code, 200)

    def test_assignment_to_another_application_does_not_grant_this_one(self):
        # Safe denial holds per-application: an assignment to app-32 is no read of
        # app-33, and still a 403 (never 404), so it cannot probe which exist.
        self._create_owned("app-32")
        self._create_owned("app-33")
        self.assignments.assign("coord-1", "app-32")
        response = self.client.get(
            "/api/v1/applications/app-33", headers=self._headers(COORDINATOR)
        )
        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json()["detail"]["reason_code"], "FORBIDDEN")


if __name__ == "__main__":
    unittest.main()
