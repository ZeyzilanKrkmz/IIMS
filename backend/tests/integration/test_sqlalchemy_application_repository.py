"""SQLAlchemy workflow adapters on in-memory SQLite.

Proves the ports behave the same on a real database as in memory: a full command
spine round-trips losslessly, optimistic concurrency is a genuine compare-and-set
(a stale version is rejected, not silently overwritten), and idempotent replay
returns the stored result. SQLite is a safe offline stand-in; PostgreSQL-specific
DDL is covered by the opt-in smoke. A StaticPool keeps one in-memory database alive
across the repository's connections.
"""

import dataclasses
import datetime
import importlib.util
import tempfile
import unittest
from pathlib import Path

import sqlalchemy as sa
from sqlalchemy.pool import StaticPool

from app.core.auth import Actor, Role
from app.modules.workflow.adapters.sql.sqlalchemy_application_repository import (
    SqlAlchemyApplicationRepository,
    SqlAlchemyIdempotencyStore,
)
from app.modules.workflow.adapters.sql.tables import metadata as workflow_metadata
from app.modules.workflow.application.command_handler import WorkflowCommandHandler
from app.modules.workflow.commands import (
    ApplyReviewDecision,
    CreateApplication,
    FinalizeValidation,
    StartValidation,
    SubmitApplication,
)
from app.modules.workflow.errors import StaleVersionError
from app.modules.workflow.models import ApplicationStatus, ReviewDecision

_NOW = datetime.datetime(2026, 12, 30, 12, 0, tzinfo=datetime.UTC)
_STUDENT = Actor("stu-1", Role.STUDENT)
_COORD = Actor("coord-1", Role.COORDINATOR)
_AUTHORITY = Actor("dec-1", Role.COMMISSION_DECISION_AUTHORITY)


def _engine() -> sa.Engine:
    return sa.create_engine(
        "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
    )


class SqlWorkflowRoundTripTest(unittest.TestCase):
    def setUp(self) -> None:
        engine = _engine()
        self.repo = SqlAlchemyApplicationRepository(engine)
        self.repo.create_schema()
        self.idem = SqlAlchemyIdempotencyStore(engine)
        self.handler = WorkflowCommandHandler(self.repo, self.idem, lambda: _NOW)

    def _drive_to_approved(self) -> None:
        self.handler.handle(
            CreateApplication(
                _STUDENT, "c", "app-1", internship_type="SUMMER", organization_name="ACME"
            )
        )
        self.handler.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        self.handler.handle(StartValidation(_COORD, "sv", "app-1", expected_version=2))
        self.handler.handle(FinalizeValidation(_COORD, "fv", "app-1", expected_version=3))
        self.handler.handle(
            ApplyReviewDecision(
                _AUTHORITY, "d", "app-1", 4, "rev-1", ReviewDecision.APPROVE, "uygun"
            )
        )

    def test_full_spine_round_trips_losslessly(self) -> None:
        self._drive_to_approved()
        app = self.repo.get("app-1")
        assert app is not None
        self.assertIs(app.status, ApplicationStatus.APPROVED)
        self.assertEqual(app.version, 5)
        self.assertEqual(app.owner_id, "stu-1")
        self.assertEqual(app.submitted_at, _NOW)
        self.assertEqual(len(app.reviews), 1)
        self.assertEqual(app.reviews[0].decided_by, "dec-1")
        self.assertEqual(app.reviews[0].application_version, 4)
        self.assertIs(app.reviews[0].decision, ReviewDecision.APPROVE)

    def test_get_missing_returns_none(self) -> None:
        self.assertIsNone(self.repo.get("absent"))

    def test_idempotent_replay_through_handler(self) -> None:
        self.handler.handle(
            CreateApplication(
                _STUDENT, "c", "app-1", internship_type="SUMMER", organization_name="ACME"
            )
        )
        first = self.handler.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        second = self.handler.handle(SubmitApplication(_STUDENT, "s", "app-1", expected_version=1))
        self.assertFalse(first.replayed)
        self.assertTrue(second.replayed)
        self.assertEqual(second.application.version, 2)

    def test_compare_and_set_rejects_stale_version(self) -> None:
        self.handler.handle(
            CreateApplication(
                _STUDENT, "c", "app-1", internship_type="SUMMER", organization_name="ACME"
            )
        )
        stored = self.repo.get("app-1")
        assert stored is not None
        bumped = dataclasses.replace(stored, version=stored.version + 1)
        with self.assertRaises(StaleVersionError):
            self.repo.update(bumped, expected_version=99)  # stored version is 1
        # The stored row is untouched.
        again = self.repo.get("app-1")
        assert again is not None
        self.assertEqual(again.version, 1)


_HAS_ALEMBIC = importlib.util.find_spec("alembic") is not None
_ALEMBIC_DIR = Path(__file__).resolve().parents[2] / "alembic"


@unittest.skipUnless(_HAS_ALEMBIC, "alembic is an optional (postgres) dependency")
class WorkflowMigrationTest(unittest.TestCase):
    def test_head_builds_workflow_schema_matching_metadata(self) -> None:
        from alembic.config import Config

        from alembic import command

        with tempfile.TemporaryDirectory() as tmp:
            url = "sqlite:///" + (Path(tmp) / "wf.db").as_posix()
            cfg = Config()
            cfg.set_main_option("script_location", str(_ALEMBIC_DIR))
            cfg.set_main_option("sqlalchemy.url", url)

            command.upgrade(cfg, "head")
            engine = sa.create_engine(url)
            inspector = sa.inspect(engine)
            tables = set(inspector.get_table_names())
            for name in workflow_metadata.tables:
                self.assertIn(name, tables)
                migrated = {col["name"] for col in inspector.get_columns(name)}
                expected = {col.name for col in workflow_metadata.tables[name].columns}
                self.assertEqual(migrated, expected, f"column drift in {name}")
            engine.dispose()

            command.downgrade(cfg, "base")
            engine = sa.create_engine(url)
            self.assertNotIn("workflow_applications", sa.inspect(engine).get_table_names())
            engine.dispose()


if __name__ == "__main__":
    unittest.main()
