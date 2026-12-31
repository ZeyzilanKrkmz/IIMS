"""HTTP contract tests for the /ready readiness endpoint.

The in-memory path is exercised end to end through the real app; the not-ready
path is tested by substituting the evaluation so the route's 200-vs-503 wiring is
checked deterministically, without depending on a reachable or unreachable
database from the test host.
"""

from __future__ import annotations

from fastapi.testclient import TestClient

import app.main as main_module
from app.core.readiness import NOT_READY, ReadinessCheck, ReadinessReport
from app.main import create_app


def test_ready_returns_200_in_memory() -> None:
    """GET /ready is 200 and ready when the app runs on the in-memory adapter."""
    client = TestClient(create_app())

    response = client.get("/ready")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ready"
    assert set(body) == {"status", "checks"}
    db = body["checks"][0]
    assert db["name"] == "database"
    assert db["status"] == "in-memory"


def test_ready_returns_503_when_not_ready(monkeypatch) -> None:  # type: ignore[no-untyped-def]
    """GET /ready is 503 (not 200) when a dependency probe fails, body carries no secret."""
    monkeypatch.setattr(
        main_module,
        "evaluate_readiness",
        lambda engine: ReadinessReport(
            NOT_READY, (ReadinessCheck("database", "fail", "OperationalError"),)
        ),
    )
    client = TestClient(main_module.create_app())

    response = client.get("/ready")

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "not_ready"
    assert body["checks"][0]["status"] == "fail"
    assert body["checks"][0]["detail"] == "OperationalError"
