"""HTTP contract tests for the audit API (docs/03 section 10)."""

from __future__ import annotations

import unittest

from fastapi.testclient import TestClient

from app.main import create_app
from app.modules.intelligence.rules.manifest import ACTIVE_RULES


class AuditApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(create_app())

    def _create(self, request_key: str, fixture: str = "valid-ek1"):
        return self.client.post(
            "/api/v1/audits",
            json={"request_key": request_key, "fixture": fixture},
        )

    def test_create_returns_201_partial_run(self):
        response = self._create("k1")
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body["status"], "PARTIAL")
        self.assertEqual(body["rule_pack_version"], "S1-2026-10-17-v1")
        self.assertEqual(body["rule_count"], 25)
        self.assertEqual(body["source"], "MOCK")
        self.assertTrue(body["run_id"])

    def test_get_run_roundtrip(self):
        run_id = self._create("k1").json()["run_id"]
        response = self.client.get(f"/api/v1/audits/{run_id}")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["run_id"], run_id)

    def test_results_ledger_shape_and_order(self):
        run_id = self._create("k1").json()["run_id"]
        results = self.client.get(f"/api/v1/audits/{run_id}/results").json()["results"]
        self.assertEqual([r["rule_code"] for r in results], [s.rule_code for s in ACTIVE_RULES])
        by_code = {r["rule_code"]: r for r in results}
        # A K rule is decided PASS on the valid document.
        self.assertEqual(by_code["BR-EK1-001"]["disposition"], "DECIDED")
        self.assertEqual(by_code["BR-EK1-001"]["decision"], "PASS")
        # A V rule is NOT_EVALUATED with a null decision (visual engine absent).
        self.assertEqual(by_code["BR-EK1-000"]["disposition"], "NOT_EVALUATED")
        self.assertIsNone(by_code["BR-EK1-000"]["decision"])

    def test_create_is_idempotent(self):
        first = self._create("k1")
        second = self._create("k1")
        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.json()["run_id"], second.json()["run_id"])

    def test_defect_fixture_fails_its_rule(self):
        run_id = self._create("k2", fixture="missing-student-no").json()["run_id"]
        results = self.client.get(f"/api/v1/audits/{run_id}/results").json()["results"]
        by_code = {r["rule_code"]: r for r in results}
        self.assertEqual(by_code["BR-EK1-001"]["decision"], "FAIL")

    def test_unknown_run_is_404(self):
        self.assertEqual(self.client.get("/api/v1/audits/nope").status_code, 404)
        self.assertEqual(self.client.get("/api/v1/audits/nope/results").status_code, 404)

    def test_unknown_fixture_is_404(self):
        response = self._create("k3", fixture="does-not-exist")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"]["reason_code"], "UNKNOWN_FIXTURE")


if __name__ == "__main__":
    unittest.main()
