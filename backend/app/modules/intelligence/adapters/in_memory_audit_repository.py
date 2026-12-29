"""In-memory audit repository (development / test adapter).

This is deliberately the simplest thing that satisfies the port: a process-local
dict. It is NOT durable and is replaced by a PostgreSQL adapter in a later slice
(ADR-003). Idempotency is enforced here by rejecting a second run that reuses an
existing request key with different content.
"""

from __future__ import annotations

from ..application.models import AuditRun


class InMemoryAuditRepository:
    """Process-local store of audit runs keyed by run id and request key."""

    def __init__(self) -> None:
        self._by_run_id: dict[str, AuditRun] = {}
        self._by_request_key: dict[str, str] = {}

    def add(self, run: AuditRun) -> None:
        if run.run_id in self._by_run_id:
            raise ValueError(f"duplicate run_id: {run.run_id}")
        if run.request_key in self._by_request_key:
            raise ValueError(f"duplicate request_key: {run.request_key}")
        self._by_run_id[run.run_id] = run
        self._by_request_key[run.request_key] = run.run_id

    def get(self, run_id: str) -> AuditRun | None:
        return self._by_run_id.get(run_id)

    def find_by_request_key(self, request_key: str) -> AuditRun | None:
        run_id = self._by_request_key.get(request_key)
        return None if run_id is None else self._by_run_id[run_id]
