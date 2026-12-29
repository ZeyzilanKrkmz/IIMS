"""Ports the audit use case depends on (docs/03 section 4: dependency inversion).

These are structural interfaces only. The in-memory adapter satisfies them today;
a SQLAlchemy adapter will satisfy the same shapes later without changing callers.
"""

from __future__ import annotations

from typing import Protocol

from .models import AuditRun


class AuditRepository(Protocol):
    """Stores and retrieves immutable audit runs.

    ``find_by_request_key`` backs idempotency: the same request key must return
    the already-stored run instead of creating a duplicate (docs/03 section 6).
    """

    def add(self, run: AuditRun) -> None: ...

    def get(self, run_id: str) -> AuditRun | None: ...

    def find_by_request_key(self, request_key: str) -> AuditRun | None: ...
