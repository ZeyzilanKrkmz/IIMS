"""initial reduced audit schema

Creates the two reduced audit tables exactly as the SQLAlchemy adapter maps them
(app/modules/intelligence/adapters/sql/tables.py): dialect-neutral types so the
same migration runs on SQLite and PostgreSQL. This is the first migration, so
there is no backfill; downgrade simply drops both tables (children first).

Revision ID: 0001_initial_audit
Revises:
Create Date: 2026-12-30
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0001_initial_audit"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "audit_runs",
        sa.Column("run_id", sa.String(64), primary_key=True),
        sa.Column("request_key", sa.String(200), nullable=False, unique=True),
        sa.Column("status", sa.String(16), nullable=False),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("rule_pack_version", sa.String(64), nullable=False),
        sa.Column("source", sa.String(32), nullable=False),
    )
    op.create_table(
        "audit_rule_results",
        sa.Column("run_id", sa.String(64), nullable=False),
        sa.Column("ordinal", sa.Integer, nullable=False),
        sa.Column("rule_code", sa.String(32), nullable=False),
        sa.Column("validator_key", sa.String(64), nullable=False),
        sa.Column("mode", sa.String(2), nullable=False),
        sa.Column("disposition", sa.String(20), nullable=False),
        sa.Column("decision", sa.String(8), nullable=True),
        sa.Column("reason_code", sa.String(64), nullable=False),
        sa.Column("reason_version", sa.String(64), nullable=False),
        sa.Column("safe_explanation", sa.Text, nullable=True),
        sa.Column("evidence_ref_ids", sa.JSON, nullable=False),
        sa.ForeignKeyConstraint(["run_id"], ["audit_runs.run_id"]),
        sa.PrimaryKeyConstraint("run_id", "ordinal"),
        sa.UniqueConstraint("run_id", "rule_code"),
    )


def downgrade() -> None:
    op.drop_table("audit_rule_results")
    op.drop_table("audit_runs")
