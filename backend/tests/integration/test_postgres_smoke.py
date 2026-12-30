"""Opt-in PostgreSQL deployment smoke test.

Runs ONLY when ``IIMS_TEST_DATABASE_URL`` points at a throwaway PostgreSQL
database: it applies the Alembic migration, round-trips one audit run through the
SQLAlchemy adapter on real PostgreSQL, then downgrades to base to clean up. It is
skipped in the offline gate, and it refuses any URL that is not PostgreSQL so it
can never drop tables in a SQLite dev file or elsewhere by accident. Point it only
at a database you are willing to have reset.
"""

from __future__ import annotations

import datetime
import importlib.util
import os
import unittest

from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.adapters.sql.engine import build_engine
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService

_URL = os.getenv("IIMS_TEST_DATABASE_URL")
_HAS_ALEMBIC = importlib.util.find_spec("alembic") is not None
_IS_POSTGRES = bool(_URL) and _URL.startswith(("postgresql://", "postgresql+"))
_RUNNABLE = bool(_URL) and _HAS_ALEMBIC and _IS_POSTGRES
_FIXED_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)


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

    def test_migrate_then_roundtrip_on_postgres(self) -> None:
        from alembic import command

        cfg = self._alembic_config()
        command.upgrade(cfg, "head")
        try:
            engine = build_engine(_URL or "")
            repo = SqlAlchemyAuditRepository(engine)
            service = AuditService(
                repository=repo, clock=lambda: _FIXED_NOW, id_factory=lambda: "pg-smoke-1"
            )
            document = get_mock_document("valid-ek1")
            assert document is not None
            run = service.request_audit(document, request_key="pg-smoke")
            self.assertEqual(repo.get(run.run_id), run)
            engine.dispose()
        finally:
            command.downgrade(cfg, "base")


if __name__ == "__main__":
    unittest.main()
