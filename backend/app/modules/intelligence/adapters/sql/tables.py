"""Reduced audit schema as SQLAlchemy Core tables (dialect-neutral types).

Types are kept generic (String/Text/JSON) so the same metadata runs on SQLite
(tests) and PostgreSQL (deployment). ``created_at`` is stored as an ISO-8601
string rather than a DateTime so a timezone-aware value round-trips exactly on
every dialect, including SQLite.
"""

from __future__ import annotations

import sqlalchemy as sa

metadata = sa.MetaData()

audit_runs = sa.Table(
    "audit_runs",
    metadata,
    sa.Column("run_id", sa.String(64), primary_key=True),
    # Idempotency key. docs/05 scopes this UNIQUE(revision_id, request_key); the
    # reduced schema has no revision yet, so request_key alone is unique here.
    sa.Column("request_key", sa.String(200), nullable=False, unique=True),
    sa.Column("status", sa.String(16), nullable=False),
    sa.Column("created_at", sa.String(40), nullable=False),
    sa.Column("rule_pack_version", sa.String(64), nullable=False),
    sa.Column("source", sa.String(32), nullable=False),
)

audit_rule_results = sa.Table(
    "audit_rule_results",
    metadata,
    sa.Column(
        "run_id",
        sa.String(64),
        sa.ForeignKey("audit_runs.run_id"),
        nullable=False,
    ),
    sa.Column("ordinal", sa.Integer, nullable=False),  # preserves manifest order
    sa.Column("rule_code", sa.String(32), nullable=False),
    sa.Column("validator_key", sa.String(64), nullable=False),
    sa.Column("mode", sa.String(2), nullable=False),
    sa.Column("disposition", sa.String(20), nullable=False),
    sa.Column("decision", sa.String(8), nullable=True),
    sa.Column("reason_code", sa.String(64), nullable=False),
    sa.Column("reason_version", sa.String(64), nullable=False),
    sa.Column("safe_explanation", sa.Text, nullable=True),
    sa.Column("evidence_ref_ids", sa.JSON, nullable=False),
    sa.PrimaryKeyConstraint("run_id", "ordinal"),
    sa.UniqueConstraint("run_id", "rule_code"),
)
