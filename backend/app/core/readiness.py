"""Readiness evaluation (database and required dependencies).

Why separate from liveness: ``/health`` proves only that the process is up, so a
liveness probe must never fail just because the database is down - otherwise an
orchestrator would kill a live pod. ``/ready`` answers a different question: is the
app able to serve requests that need its dependencies right now? Per docs/03
section 13 readiness today means the configured database; the durable worker and
the AI/VLM runtime are explicitly a separate capability and are NOT asserted here.

The probe runs a real ``SELECT 1`` - it never assumes the database is up. Failures
are reported by their SQLAlchemy error class only; the DSN (which carries a
password) is never placed in the response.
"""

from __future__ import annotations

from dataclasses import dataclass

import sqlalchemy as sa

# Check status values. "ok"/"fail" are real probe outcomes against a configured
# dependency; "in-memory" means no external dependency is configured (dev adapter),
# which is a ready state because there is nothing external to be unready on.
STATUS_OK = "ok"
STATUS_FAIL = "fail"
STATUS_IN_MEMORY = "in-memory"

READY = "ready"
NOT_READY = "not_ready"


@dataclass(frozen=True)
class ReadinessCheck:
    """One dependency's readiness outcome. ``detail`` never contains secrets."""

    name: str
    status: str
    detail: str


@dataclass(frozen=True)
class ReadinessReport:
    """Aggregate readiness across every checked dependency."""

    status: str
    checks: tuple[ReadinessCheck, ...]

    @property
    def ready(self) -> bool:
        """True only when the overall status is READY."""
        return self.status == READY


def _probe_database(engine: sa.Engine) -> ReadinessCheck:
    """Run ``SELECT 1`` against ``engine`` and report the outcome.

    Only the error class name is surfaced on failure, never ``str(exc)``, because
    a SQLAlchemy/driver error message can echo the connection URL and its password.
    """
    try:
        with engine.connect() as conn:
            conn.execute(sa.text("SELECT 1"))
    except sa.exc.SQLAlchemyError as exc:
        return ReadinessCheck("database", STATUS_FAIL, type(exc).__name__)
    return ReadinessCheck("database", STATUS_OK, "SELECT 1")


def evaluate_readiness(engine: sa.Engine | None) -> ReadinessReport:
    """Evaluate readiness for the running environment.

    ``engine is None`` means no ``IIMS_DATABASE_URL`` is configured, so the app runs
    on the in-memory dev adapter: there is no external dependency to be unready on,
    and the report is READY with the database check labelled ``in-memory`` so it is
    never misread as a healthy PostgreSQL.
    """
    if engine is None:
        check = ReadinessCheck(
            "database", STATUS_IN_MEMORY, "no IIMS_DATABASE_URL; in-memory dev adapter"
        )
        return ReadinessReport(READY, (check,))

    check = _probe_database(engine)
    status = READY if check.status == STATUS_OK else NOT_READY
    return ReadinessReport(status, (check,))
