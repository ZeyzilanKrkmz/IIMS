"""SQLAlchemy adapters for the workflow ports (BC-03/BC-06).

``update`` is a real compare-and-set: it writes the application row only WHERE the
stored version still equals the expected version, so a lost update surfaces as
STALE_VERSION instead of a silent overwrite (docs/04 section 9). Reviews are
rewritten inside the same transaction as the aggregate, so a run and its decisions
stay consistent. Production uses Alembic for the schema; ``create_schema`` exists
only so a test or local SQLite run can bootstrap directly.
"""

from __future__ import annotations

import datetime
from collections.abc import Sequence
from typing import Any

import sqlalchemy as sa

from ...application.ports import IdempotencyRecord
from ...errors import StaleVersionError
from ...models import Application, ApplicationStatus, CommissionReview, ReviewDecision
from .tables import (
    metadata,
    workflow_applications,
    workflow_commission_reviews,
    workflow_idempotency,
)


class SqlAlchemyApplicationRepository:
    """Store application aggregates with optimistic concurrency on ``version``."""

    def __init__(self, engine: sa.Engine) -> None:
        self._engine = engine

    def create_schema(self) -> None:
        """Create the workflow tables (dev/test convenience; prod uses Alembic)."""
        metadata.create_all(self._engine)

    def get(self, application_id: str) -> Application | None:
        with self._engine.connect() as conn:
            header = (
                conn.execute(
                    sa.select(workflow_applications).where(
                        workflow_applications.c.application_id == application_id
                    )
                )
                .mappings()
                .first()
            )
            if header is None:
                return None
            reviews = (
                conn.execute(
                    sa.select(workflow_commission_reviews)
                    .where(workflow_commission_reviews.c.application_id == application_id)
                    .order_by(workflow_commission_reviews.c.ordinal)
                )
                .mappings()
                .all()
            )
        return _to_application(header, reviews)

    def add(self, application: Application) -> None:
        with self._engine.begin() as conn:
            try:
                conn.execute(sa.insert(workflow_applications).values(_header_values(application)))
            except sa.exc.IntegrityError as exc:
                raise ValueError(f"duplicate application_id: {application.application_id}") from exc
            _write_reviews(conn, application)

    def update(self, application: Application, expected_version: int) -> None:
        with self._engine.begin() as conn:
            result = conn.execute(
                sa.update(workflow_applications)
                .where(
                    workflow_applications.c.application_id == application.application_id,
                    workflow_applications.c.version == expected_version,
                )
                .values(_header_values(application))
            )
            if result.rowcount == 0:
                raise StaleVersionError(
                    f"compare-and-set failed for {application.application_id} "
                    f"at version {expected_version}"
                )
            conn.execute(
                sa.delete(workflow_commission_reviews).where(
                    workflow_commission_reviews.c.application_id == application.application_id
                )
            )
            _write_reviews(conn, application)


class SqlAlchemyIdempotencyStore:
    """Store idempotency records (G-17)."""

    def __init__(self, engine: sa.Engine) -> None:
        self._engine = engine

    def create_schema(self) -> None:
        metadata.create_all(self._engine)

    def get(self, key: str) -> IdempotencyRecord | None:
        with self._engine.connect() as conn:
            row = (
                conn.execute(
                    sa.select(workflow_idempotency).where(workflow_idempotency.c.key == key)
                )
                .mappings()
                .first()
            )
        if row is None:
            return None
        return IdempotencyRecord(
            key=row["key"],
            fingerprint=row["fingerprint"],
            application_id=row["application_id"],
            version=row["version"],
        )

    def put(self, record: IdempotencyRecord) -> None:
        with self._engine.begin() as conn:
            conn.execute(
                sa.insert(workflow_idempotency).values(
                    key=record.key,
                    fingerprint=record.fingerprint,
                    application_id=record.application_id,
                    version=record.version,
                )
            )


def _header_values(application: Application) -> dict[str, Any]:
    return {
        "application_id": application.application_id,
        "owner_id": application.owner_id,
        "status": application.status.value,
        "version": application.version,
        "created_at": application.created_at.isoformat(),
        "internship_type": application.internship_type,
        "organization_name": application.organization_name,
        "submitted_at": None
        if application.submitted_at is None
        else application.submitted_at.isoformat(),
    }


def _write_reviews(conn: sa.Connection, application: Application) -> None:
    if not application.reviews:
        return
    conn.execute(
        sa.insert(workflow_commission_reviews),
        [
            {
                "review_id": review.review_id,
                "application_id": review.application_id,
                "ordinal": index,
                "application_version": review.application_version,
                "decided_by": review.decided_by,
                "decision": review.decision.value,
                "reason": review.reason,
                "decided_at": review.decided_at.isoformat(),
            }
            for index, review in enumerate(application.reviews)
        ],
    )


def _to_review(row: sa.RowMapping) -> CommissionReview:
    return CommissionReview(
        review_id=row["review_id"],
        application_id=row["application_id"],
        application_version=row["application_version"],
        decided_by=row["decided_by"],
        decision=ReviewDecision(row["decision"]),
        reason=row["reason"],
        decided_at=datetime.datetime.fromisoformat(row["decided_at"]),
    )


def _to_application(header: sa.RowMapping, reviews: Sequence[sa.RowMapping]) -> Application:
    return Application(
        application_id=header["application_id"],
        owner_id=header["owner_id"],
        status=ApplicationStatus(header["status"]),
        version=header["version"],
        created_at=datetime.datetime.fromisoformat(header["created_at"]),
        internship_type=header["internship_type"],
        organization_name=header["organization_name"],
        submitted_at=None
        if header["submitted_at"] is None
        else datetime.datetime.fromisoformat(header["submitted_at"]),
        reviews=tuple(_to_review(row) for row in reviews),
    )
