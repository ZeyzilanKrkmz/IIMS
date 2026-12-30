"""Audit service unit tests with injected clock, id factory and in-memory repo."""

import datetime
import unittest

from app.modules.intelligence.adapters.in_memory_audit_repository import InMemoryAuditRepository
from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.application.audit_service import AuditService, _derive_status
from app.modules.intelligence.application.models import AuditRunStatus
from app.modules.intelligence.rules.contracts import (
    Disposition,
    RuleCandidate,
    k_fail,
    k_not_evaluated,
    k_pass,
)

_FIXED_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)


class _IncrementingIds:
    def __init__(self) -> None:
        self.count = 0

    def __call__(self) -> str:
        self.count += 1
        return f"run-{self.count}"


def _service() -> AuditService:
    return AuditService(
        repository=InMemoryAuditRepository(),
        clock=lambda: _FIXED_NOW,
        id_factory=_IncrementingIds(),
    )


def _doc():
    document = get_mock_document("valid-ek1")
    assert document is not None
    return document


class RequestAuditTest(unittest.TestCase):
    def test_creates_immutable_partial_run(self):
        run = _service().request_audit(_doc(), request_key="k1")
        self.assertEqual(run.run_id, "run-1")
        self.assertEqual(run.created_at, _FIXED_NOW)
        self.assertEqual(run.rule_pack_version, "S1-2026-10-17-v1")
        self.assertEqual(run.source, "MOCK")
        self.assertEqual(len(run.ledger), 25)
        self.assertEqual(run.status, AuditRunStatus.PARTIAL)  # V/H NOT_EVALUATED

    def test_idempotent_on_request_key(self):
        service = _service()
        first = service.request_audit(_doc(), request_key="k1")
        second = service.request_audit(_doc(), request_key="k1")
        self.assertEqual(first.run_id, second.run_id)  # no duplicate created

    def test_distinct_keys_make_distinct_runs(self):
        service = _service()
        first = service.request_audit(_doc(), request_key="k1")
        second = service.request_audit(_doc(), request_key="k2")
        self.assertNotEqual(first.run_id, second.run_id)

    def test_get_run_roundtrip(self):
        service = _service()
        run = service.request_audit(_doc(), request_key="k1")
        self.assertEqual(service.get_run(run.run_id), run)
        self.assertIsNone(service.get_run("missing"))


class DeriveStatusTest(unittest.TestCase):
    def test_all_decided_is_succeeded(self):
        ledger = (k_pass("R1", "v"), k_fail("R2", "v", "REASON"))
        self.assertEqual(_derive_status(ledger), AuditRunStatus.SUCCEEDED)

    def test_any_not_evaluated_is_partial(self):
        ledger = (k_pass("R1", "v"), k_not_evaluated("R2", "v", "V"))
        self.assertEqual(_derive_status(ledger), AuditRunStatus.PARTIAL)

    def test_any_error_is_failed(self):
        ledger: tuple[RuleCandidate, ...] = (
            k_pass("R1", "v"),
            RuleCandidate("R2", "v", "K", Disposition.ERROR, None, "REASON"),
        )
        self.assertEqual(_derive_status(ledger), AuditRunStatus.FAILED)
        # Decision stays null for a non-decided disposition (INV-11 sanity).
        self.assertIsNone(ledger[1].decision)


if __name__ == "__main__":
    unittest.main()
