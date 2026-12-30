"""Ports the workflow command handler depends on (docs/03 section 4).

Structural interfaces only; an in-memory adapter satisfies them today and a
SQLAlchemy adapter will satisfy the same shapes later (ADR-0004 lineage) without
changing the handler.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol

from ..models import Application


@dataclass(frozen=True)
class IdempotencyRecord:
    """The stored outcome of a previously handled command (G-17)."""

    key: str
    fingerprint: str
    application_id: str
    version: int


class ApplicationRepository(Protocol):
    """Stores and retrieves application aggregates with optimistic concurrency."""

    def get(self, application_id: str) -> Application | None: ...

    def add(self, application: Application) -> None:
        """Insert a new aggregate; raise if the id already exists."""
        ...

    def update(self, application: Application, expected_version: int) -> None:
        """Compare-and-set: write only if the stored version still matches."""
        ...


class IdempotencyStore(Protocol):
    """Records command outcomes keyed by idempotency key (G-17)."""

    def get(self, key: str) -> IdempotencyRecord | None: ...

    def put(self, record: IdempotencyRecord) -> None: ...
