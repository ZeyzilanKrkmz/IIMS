"""Unit tests for readiness evaluation.

These test the pure evaluation in ``app.core.readiness`` without the HTTP layer:
the in-memory case, a real working engine (SQLite ``SELECT 1``), and a failing
engine - including the guarantee that a driver error never leaks the DSN/password.
"""

from __future__ import annotations

from typing import cast

import sqlalchemy as sa

from app.core.readiness import (
    NOT_READY,
    READY,
    STATUS_FAIL,
    STATUS_IN_MEMORY,
    STATUS_OK,
    evaluate_readiness,
)


def test_in_memory_is_ready_and_labelled() -> None:
    """No engine (no IIMS_DATABASE_URL) is ready, with the db check labelled in-memory."""
    report = evaluate_readiness(None)

    assert report.ready is True
    assert report.status == READY
    assert len(report.checks) == 1
    check = report.checks[0]
    assert check.name == "database"
    assert check.status == STATUS_IN_MEMORY


def test_working_engine_is_ready() -> None:
    """A reachable database (SQLite answering SELECT 1) is ready."""
    engine = sa.create_engine("sqlite://", future=True)

    report = evaluate_readiness(engine)

    assert report.ready is True
    assert report.status == READY
    assert report.checks[0].status == STATUS_OK


class _BoomEngine:
    """Stand-in engine whose connect() fails the way a down database would.

    The error message deliberately embeds a password so the test can prove the
    readiness detail never echoes it.
    """

    def connect(self) -> object:
        raise sa.exc.OperationalError(
            "SELECT 1",
            {},
            Exception('connection to server at "db.internal" failed: password=hunter2'),
        )


def test_failing_engine_is_not_ready_without_leaking_secrets() -> None:
    """A failing probe reports not_ready by error CLASS only - never the DSN/password."""
    report = evaluate_readiness(cast(sa.Engine, _BoomEngine()))

    assert report.ready is False
    assert report.status == NOT_READY
    check = report.checks[0]
    assert check.status == STATUS_FAIL
    assert check.detail == "OperationalError"
    # The password and host from the driver message must not appear anywhere.
    assert "hunter2" not in check.detail
    assert "db.internal" not in check.detail
