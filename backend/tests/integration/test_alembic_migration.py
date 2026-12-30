"""Alembic migration check, run against a throwaway SQLite database.

This executes the real migration (upgrade then downgrade) and asserts the schema
it builds matches the SQLAlchemy adapter's metadata exactly, so the Alembic path
(PostgreSQL deployment) and ``create_schema`` (SQLite tests) cannot drift apart.
SQLite is used as a safe, offline stand-in; PostgreSQL-specific DDL is covered by
the opt-in smoke test. Skipped when Alembic (an optional dependency) is absent.
"""

from __future__ import annotations

import importlib.util
import tempfile
import unittest
from pathlib import Path

import sqlalchemy as sa

from app.modules.intelligence.adapters.sql.tables import metadata

_HAS_ALEMBIC = importlib.util.find_spec("alembic") is not None
_ALEMBIC_DIR = Path(__file__).resolve().parents[2] / "alembic"


@unittest.skipUnless(_HAS_ALEMBIC, "alembic is an optional (postgres) dependency")
class AlembicMigrationTest(unittest.TestCase):
    def _config(self, url: str):  # type: ignore[no-untyped-def]
        from alembic.config import Config

        cfg = Config()
        cfg.set_main_option("script_location", str(_ALEMBIC_DIR))
        cfg.set_main_option("sqlalchemy.url", url)
        return cfg

    def test_upgrade_matches_adapter_metadata_then_downgrades(self) -> None:
        from alembic import command

        with tempfile.TemporaryDirectory() as tmp:
            url = "sqlite:///" + (Path(tmp) / "audit.db").as_posix()
            cfg = self._config(url)

            command.upgrade(cfg, "0001_initial_audit")
            engine = sa.create_engine(url)
            inspector = sa.inspect(engine)
            created = {name for name in inspector.get_table_names() if name != "alembic_version"}
            self.assertEqual(created, set(metadata.tables))
            for table_name, table in metadata.tables.items():
                migrated = {col["name"] for col in inspector.get_columns(table_name)}
                self.assertEqual(
                    migrated, {col.name for col in table.columns}, f"column drift in {table_name}"
                )
            engine.dispose()

            command.downgrade(cfg, "base")
            engine = sa.create_engine(url)
            remaining = set(sa.inspect(engine).get_table_names())
            self.assertNotIn("audit_runs", remaining)
            self.assertNotIn("audit_rule_results", remaining)
            engine.dispose()


if __name__ == "__main__":
    unittest.main()
