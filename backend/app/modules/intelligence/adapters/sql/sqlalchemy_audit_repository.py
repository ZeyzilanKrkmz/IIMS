"""SQLAlchemy implementation of the AuditRepository port.

Each run is written parent-then-children inside one transaction, so a run and
its ledger rows are stored atomically (docs/03 section 6). Duplicate run_id /
request_key are rejected with a ValueError to match the in-memory adapter's
contract. Reconstruction rebuilds typed RuleCandidate objects, so INV-11 is
re-checked on read.
"""

from __future__ import annotations

import datetime
from collections.abc import Sequence
from typing import Any

import sqlalchemy as sa

from ...application.models import AuditRun, AuditRunStatus
from ...rules.contracts import Decision, Disposition, RuleCandidate
from .tables import audit_rule_results, audit_runs, metadata


class SqlAlchemyAuditRepository:
    """Store audit runs in any SQLAlchemy-supported database."""

    def __init__(self, engine: sa.Engine) -> None:
        self._engine = engine

    def create_schema(self) -> None:
        """Create the reduced audit tables (dev/test convenience).

        Production uses Alembic migrations instead (ADR-014); this helper exists
        so a test or a local SQLite run can bootstrap the schema directly.
        """
        metadata.create_all(self._engine)

    def add(self, run: AuditRun) -> None:
        with self._engine.begin() as conn:
            if self._exists(conn, audit_runs.c.run_id, run.run_id):
                raise ValueError(f"duplicate run_id: {run.run_id}")
            if self._exists(conn, audit_runs.c.request_key, run.request_key):
                raise ValueError(f"duplicate request_key: {run.request_key}")
            conn.execute(
                sa.insert(audit_runs).values(
                    run_id=run.run_id,
                    request_key=run.request_key,
                    status=run.status.value,
                    created_at=run.created_at.isoformat(),
                    rule_pack_version=run.rule_pack_version,
                    source=run.source,
                )
            )
            conn.execute(sa.insert(audit_rule_results), _result_rows(run))

    def get(self, run_id: str) -> AuditRun | None:
        with self._engine.connect() as conn:
            header = (
                conn.execute(sa.select(audit_runs).where(audit_runs.c.run_id == run_id))
                .mappings()
                .first()
            )
            if header is None:
                return None
            rows = (
                conn.execute(
                    sa.select(audit_rule_results)
                    .where(audit_rule_results.c.run_id == run_id)
                    .order_by(audit_rule_results.c.ordinal)
                )
                .mappings()
                .all()
            )
        return _to_run(header, rows)

    def find_by_request_key(self, request_key: str) -> AuditRun | None:
        with self._engine.connect() as conn:
            run_id = conn.execute(
                sa.select(audit_runs.c.run_id).where(audit_runs.c.request_key == request_key)
            ).scalar_one_or_none()
        return None if run_id is None else self.get(run_id)

    @staticmethod
    def _exists(conn: sa.Connection, column: sa.ColumnElement[str], value: str) -> bool:
        found = conn.execute(sa.select(column).where(column == value)).first()
        return found is not None


def _result_rows(run: AuditRun) -> list[dict[str, Any]]:
    return [
        {
            "run_id": run.run_id,
            "ordinal": index,
            "rule_code": candidate.rule_code,
            "validator_key": candidate.validator_key,
            "mode": candidate.mode,
            "disposition": candidate.disposition.value,
            "decision": None if candidate.decision is None else candidate.decision.value,
            "reason_code": candidate.reason_code,
            "reason_version": candidate.reason_version,
            "safe_explanation": candidate.safe_explanation,
            "evidence_ref_ids": list(candidate.evidence_ref_ids),
        }
        for index, candidate in enumerate(run.ledger)
    ]


def _to_candidate(row: sa.RowMapping) -> RuleCandidate:
    decision = row["decision"]
    return RuleCandidate(
        rule_code=row["rule_code"],
        validator_key=row["validator_key"],
        mode=row["mode"],
        disposition=Disposition(row["disposition"]),
        decision=None if decision is None else Decision(decision),
        reason_code=row["reason_code"],
        reason_version=row["reason_version"],
        safe_explanation=row["safe_explanation"],
        evidence_ref_ids=tuple(row["evidence_ref_ids"]),
    )


def _to_run(header: sa.RowMapping, rows: Sequence[sa.RowMapping]) -> AuditRun:
    return AuditRun(
        run_id=header["run_id"],
        request_key=header["request_key"],
        status=AuditRunStatus(header["status"]),
        created_at=datetime.datetime.fromisoformat(header["created_at"]),
        rule_pack_version=header["rule_pack_version"],
        source=header["source"],
        ledger=tuple(_to_candidate(row) for row in rows),
    )
