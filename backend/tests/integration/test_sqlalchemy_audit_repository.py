"""SQLAlchemy audit repository, exercised on in-memory SQLite.

SQLite only proves the ORM mapping and the port contract; PostgreSQL-specific
behaviour (JSONB, native uuid, concurrency) is a separate gated step (ARCH-T11).
A StaticPool keeps the one in-memory database alive across connections.
"""

import datetime
import unittest

import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool

from app.main import create_app
from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.intelligence.application.models import AuditRunStatus

_FIXED_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)


class _Ids:
    def __init__(self) -> None:
        self.count = 0

    def __call__(self) -> str:
        self.count += 1
        return f"run-{self.count}"


def _repo() -> SqlAlchemyAuditRepository:
    engine = sa.create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    repo = SqlAlchemyAuditRepository(engine)
    repo.create_schema()
    return repo


def _service(repo: SqlAlchemyAuditRepository) -> AuditService:
    return AuditService(repository=repo, clock=lambda: _FIXED_NOW, id_factory=_Ids())


def _doc():
    document = get_mock_document("valid-ek1")
    assert document is not None
    return document


class SqlAlchemyAuditRepositoryTest(unittest.TestCase):
    def test_roundtrip_is_lossless(self):
        repo = _repo()
        run = _service(repo).request_audit(_doc(), request_key="k1")
        self.assertEqual(repo.get(run.run_id), run)  # full equality incl. ledger

    def test_persisted_ledger_shape(self):
        repo = _repo()
        run = _service(repo).request_audit(_doc(), request_key="k1")
        fetched = repo.get(run.run_id)
        assert fetched is not None
        self.assertEqual(fetched.status, AuditRunStatus.PARTIAL)
        self.assertEqual(len(fetched.ledger), 25)
        by_code = {c.rule_code: c for c in fetched.ledger}
        self.assertEqual(by_code["BR-EK1-001"].decision.value, "PASS")
        self.assertIsNone(by_code["BR-EK1-000"].decision)

    def test_idempotent_through_service(self):
        repo = _repo()
        service = _service(repo)
        first = service.request_audit(_doc(), request_key="k1")
        second = service.request_audit(_doc(), request_key="k1")
        self.assertEqual(first.run_id, second.run_id)

    def test_find_by_request_key(self):
        repo = _repo()
        run = _service(repo).request_audit(_doc(), request_key="k1")
        self.assertEqual(repo.find_by_request_key("k1"), run)
        self.assertIsNone(repo.find_by_request_key("absent"))

    def test_duplicate_add_rejected(self):
        repo = _repo()
        run = _service(repo).request_audit(_doc(), request_key="k1")
        with self.assertRaises(ValueError):
            repo.add(run)

    def test_get_missing_returns_none(self):
        self.assertIsNone(_repo().get("missing"))


class SqlBackedApiTest(unittest.TestCase):
    """The audit API works unchanged over the SQLAlchemy repository."""

    def test_create_then_read_results_is_persisted(self):
        client = TestClient(create_app(audit_repository=_repo()))
        created = client.post(
            "/api/v1/audits",
            json={"request_key": "k1", "fixture": "valid-ek1"},
        )
        self.assertEqual(created.status_code, 201)
        run_id = created.json()["run_id"]

        results = client.get(f"/api/v1/audits/{run_id}/results").json()["results"]
        self.assertEqual(len(results), 25)
        by_code = {r["rule_code"]: r for r in results}
        self.assertEqual(by_code["BR-EK1-001"]["decision"], "PASS")


if __name__ == "__main__":
    unittest.main()
