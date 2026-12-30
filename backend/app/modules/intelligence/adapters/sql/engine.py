"""SQLAlchemy engine factory for the audit store.

Kept tiny and dialect-neutral: the URL (which may carry a password) comes from
configuration, never a literal here. ``pool_pre_ping`` makes a pooled connection
recover from a server-side drop, which matters for a long-lived PostgreSQL
deployment but is harmless for SQLite.
"""

from __future__ import annotations

import sqlalchemy as sa


def build_engine(url: str) -> sa.Engine:
    """Create a SQLAlchemy engine for ``url`` (e.g. a PostgreSQL DSN)."""
    return sa.create_engine(url, pool_pre_ping=True, future=True)
