"""workflow schema (applications, commission reviews, idempotency)

Creates the workflow tables exactly as workflow/adapters/sql/tables.py maps them
(BC-03/BC-06). Dialect-neutral types, so the same migration runs on SQLite and
PostgreSQL. Downgrade drops them children-first.

Revision ID: 0002_workflow
Revises: 0001_initial_audit
Create Date: 2026-12-30
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0002_workflow"
down_revision: str | None = "0001_initial_audit"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "workflow_applications",
        sa.Column("application_id", sa.String(64), primary_key=True),
        sa.Column("owner_id", sa.String(64), nullable=False),
        sa.Column("status", sa.String(32), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
        sa.Column("created_at", sa.String(40), nullable=False),
        sa.Column("internship_type", sa.String(64), nullable=True),
        sa.Column("organization_name", sa.String(200), nullable=True),
        sa.Column("submitted_at", sa.String(40), nullable=True),
    )
    op.create_table(
        "workflow_commission_reviews",
        sa.Column("review_id", sa.String(64), primary_key=True),
        sa.Column("application_id", sa.String(64), nullable=False),
        sa.Column("ordinal", sa.Integer, nullable=False),
        sa.Column("application_version", sa.Integer, nullable=False),
        sa.Column("decided_by", sa.String(64), nullable=False),
        sa.Column("decision", sa.String(20), nullable=False),
        sa.Column("reason", sa.Text, nullable=False),
        sa.Column("decided_at", sa.String(40), nullable=False),
        sa.ForeignKeyConstraint(["application_id"], ["workflow_applications.application_id"]),
        sa.UniqueConstraint("application_id", "ordinal"),
    )
    op.create_table(
        "workflow_idempotency",
        sa.Column("key", sa.String(200), primary_key=True),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("application_id", sa.String(64), nullable=False),
        sa.Column("version", sa.Integer, nullable=False),
    )


def downgrade() -> None:
    op.drop_table("workflow_idempotency")
    op.drop_table("workflow_commission_reviews")
    op.drop_table("workflow_applications")
