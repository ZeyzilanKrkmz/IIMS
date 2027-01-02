"""Opt-in PostgreSQL deployment smoke test.

Runs ONLY when ``IIMS_TEST_DATABASE_URL`` points at a throwaway PostgreSQL
database: it applies the Alembic migration to ``head``, round-trips both stores
(the audit run and the full workflow command spine) through their SQLAlchemy
adapters on real PostgreSQL, then downgrades to ``base`` to clean up. It is skipped
in the offline gate, and it refuses any URL that is not PostgreSQL so it can never
drop tables in a SQLite dev file or elsewhere by accident. Point it only at a
database you are willing to have reset.

Why both stores: the offline SQLite integration tests stand in for the adapters'
behaviour, but PostgreSQL-specific DDL and the real ``UPDATE ... WHERE version=?``
compare-and-set are only exercised here, against the migrated schema rather than
``create_schema`` - so the migration and the adapters are checked to agree.
"""

from __future__ import annotations

import dataclasses
import datetime
import importlib.util
import os
import unittest

from app.core.auth import Actor, Role
from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.adapters.sql.engine import build_engine
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.workflow.adapters.sql.sqlalchemy_application_repository import (
    SqlAlchemyApplicationRepository,
    SqlAlchemyIdempotencyStore,
)
from app.modules.workflow.application.command_handler import WorkflowCommandHandler
from app.modules.workflow.commands import CreateApplication, SubmitApplication
from app.modules.workflow.errors import StaleVersionError
from app.modules.workflow.models import ApplicationStatus

_URL = os.getenv("IIMS_TEST_DATABASE_URL")
_HAS_ALEMBIC = importlib.util.find_spec("alembic") is not None
_IS_POSTGRES = bool(_URL) and _URL.startswith(("postgresql://", "postgresql+"))
_RUNNABLE = bool(_URL) and _HAS_ALEMBIC and _IS_POSTGRES
_FIXED_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)
_STUDENT = Actor("stu-pg", Role.STUDENT)


@unittest.skipUnless(
    _RUNNABLE, "set IIMS_TEST_DATABASE_URL to a throwaway PostgreSQL DSN (alembic required)"
)
class PostgresSmokeTest(unittest.TestCase):
    def _alembic_config(self):  # type: ignore[no-untyped-def]
        from pathlib import Path

        from alembic.config import Config

        cfg = Config()
        cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[2] / "alembic"))
        cfg.set_main_option("sqlalchemy.url", _URL or "")
        return cfg

    def setUp(self) -> None:
        from alembic import command

        self._cfg = self._alembic_config()
        command.upgrade(self._cfg, "head")
        self.engine = build_engine(_URL or "")

    def tearDown(self) -> None:
        from alembic import command

        self.engine.dispose()
        command.downgrade(self._cfg, "base")

    def test_audit_run_round_trips_on_postgres(self) -> None:
        repo = SqlAlchemyAuditRepository(self.engine)
        service = AuditService(
            repository=repo, clock=lambda: _FIXED_NOW, id_factory=lambda: "pg-smoke-1"
        )
        document = get_mock_document("valid-ek1")
        assert document is not None
        run = service.request_audit(document, request_key="pg-smoke")
        self.assertEqual(repo.get(run.run_id), run)

    def test_workflow_spine_round_trips_on_postgres(self) -> None:
        repo = SqlAlchemyApplicationRepository(self.engine)
        idem = SqlAlchemyIdempotencyStore(self.engine)
        handler = WorkflowCommandHandler(repo, idem, lambda: _FIXED_NOW)

        handler.handle(
            CreateApplication(
                _STUDENT, "c", "app-pg", internship_type="SUMMER", organization_name="ACME"
            )
        )
        first = handler.handle(SubmitApplication(_STUDENT, "s", "app-pg", expected_version=1))
        second = handler.handle(SubmitApplication(_STUDENT, "s", "app-pg", expected_version=1))

        # Idempotent replay returns the stored result on real PostgreSQL.
        self.assertFalse(first.replayed)
        self.assertTrue(second.replayed)

        app = repo.get("app-pg")
        assert app is not None
        self.assertIs(app.status, ApplicationStatus.SUBMITTED)
        self.assertEqual(app.version, 2)
        self.assertEqual(app.owner_id, "stu-pg")

        # Real UPDATE ... WHERE version=? compare-and-set: a stale expected_version
        # updates zero rows and is rejected, not silently applied.
        bumped = dataclasses.replace(app, version=app.version + 1)
        with self.assertRaises(StaleVersionError):
            repo.update(bumped, expected_version=99)
        again = repo.get("app-pg")
        assert again is not None
        self.assertEqual(again.version, 2)


if __name__ == "__main__":
    unittest.main()
