"""Smoke test for the liveness health endpoint.

Why: this is the minimal automated proof that the bootstrap backend starts and
answers an HTTP request. It uses Starlette's in-process TestClient so no running
server or network port is required.
"""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import __version__, create_app


def test_health_endpoint_returns_ok() -> None:
    """GET /health returns 200 with a well-formed liveness payload."""
    client = TestClient(create_app())

    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["version"] == __version__
    assert set(body) == {"status", "service", "version", "environment"}
