"""In-memory workflow adapters (development / test).

Process-local dicts that satisfy the repository and idempotency ports. Not durable;
a SQLAlchemy adapter replaces them in a later slice (ADR-0004 lineage). ``update``
is a compare-and-set: it writes only if the stored version still matches, so a lost
update between load and write surfaces as STALE_VERSION rather than silent overwrite.
"""

from __future__ import annotations

from ..application.ports import IdempotencyRecord
from ..errors import StaleVersionError
from ..models import Application


class InMemoryApplicationRepository:
    """Process-local store of application aggregates keyed by id."""

    def __init__(self) -> None:
        self._by_id: dict[str, Application] = {}

    def get(self, application_id: str) -> Application | None:
        return self._by_id.get(application_id)

    def add(self, application: Application) -> None:
        if application.application_id in self._by_id:
            raise ValueError(f"duplicate application_id: {application.application_id}")
        self._by_id[application.application_id] = application

    def update(self, application: Application, expected_version: int) -> None:
        stored = self._by_id.get(application.application_id)
        if stored is None:
            raise StaleVersionError(f"application not found: {application.application_id}")
        if stored.version != expected_version:
            raise StaleVersionError(f"expected version {expected_version}, found {stored.version}")
        self._by_id[application.application_id] = application


class InMemoryIdempotencyStore:
    """Process-local idempotency records keyed by idempotency key."""

    def __init__(self) -> None:
        self._by_key: dict[str, IdempotencyRecord] = {}

    def get(self, key: str) -> IdempotencyRecord | None:
        return self._by_key.get(key)

    def put(self, record: IdempotencyRecord) -> None:
        self._by_key[record.key] = record
