"""Workflow schema as SQLAlchemy Core tables (dialect-neutral types).

Mirrors the aggregate in workflow/models.py so the same metadata runs on SQLite
(tests) and PostgreSQL (deployment). Like the audit schema, timestamps are stored
as ISO-8601 strings so a timezone-aware value round-trips exactly on every dialect.
``version`` backs optimistic concurrency: updates are a compare-and-set on it.
"""

from __future__ import annotations

import sqlalchemy as sa

metadata = sa.MetaData()

workflow_applications = sa.Table(
    "workflow_applications",
    metadata,
    sa.Column("application_id", sa.String(64), primary_key=True),
    sa.Column("owner_id", sa.String(64), nullable=False),
    sa.Column("status", sa.String(32), nullable=False),
    sa.Column("version", sa.Integer, nullable=False),
    sa.Column("created_at", sa.String(40), nullable=False),
    sa.Column("internship_type", sa.String(64), nullable=True),
    sa.Column("organization_name", sa.String(200), nullable=True),
    sa.Column("submitted_at", sa.String(40), nullable=True),
)

workflow_commission_reviews = sa.Table(
    "workflow_commission_reviews",
    metadata,
    sa.Column("review_id", sa.String(64), primary_key=True),
    sa.Column(
        "application_id",
        sa.String(64),
        sa.ForeignKey("workflow_applications.application_id"),
        nullable=False,
    ),
    sa.Column("ordinal", sa.Integer, nullable=False),  # preserves append order
    sa.Column("application_version", sa.Integer, nullable=False),
    sa.Column("decided_by", sa.String(64), nullable=False),
    sa.Column("decision", sa.String(20), nullable=False),
    sa.Column("reason", sa.Text, nullable=False),
    sa.Column("decided_at", sa.String(40), nullable=False),
    sa.UniqueConstraint("application_id", "ordinal"),
)

workflow_idempotency = sa.Table(
    "workflow_idempotency",
    metadata,
    sa.Column("key", sa.String(200), primary_key=True),
    sa.Column("fingerprint", sa.String(64), nullable=False),
    sa.Column("application_id", sa.String(64), nullable=False),
    sa.Column("version", sa.Integer, nullable=False),
)
