"""SQLAlchemy engine factory for the audit store.

Kept tiny and dialect-neutral: the URL (which may carry a password) comes from
configuration, never a literal here. ``pool_pre_ping`` makes a pooled connection
recover from a server-side drop, which matters for a long-lived PostgreSQL
deployment but is harmless for SQLite.
"""

from __future__ import annotations

import sqlalchemy as sa

# Seconds to wait for a PostgreSQL TCP connect before giving up. Bounds any call
# that opens a connection - including the readiness probe - so a hung or
# unreachable host surfaces as a fast failure instead of blocking. psycopg honours
# ``connect_timeout``; SQLite is file-local and takes no such argument.
_PG_CONNECT_TIMEOUT_SECONDS = 5


def build_engine(url: str) -> sa.Engine:
    """Create a SQLAlchemy engine for ``url`` (e.g. a PostgreSQL DSN)."""
    connect_args: dict[str, object] = {}
    if url.startswith(("postgresql://", "postgresql+")):
        connect_args["connect_timeout"] = _PG_CONNECT_TIMEOUT_SECONDS
    return sa.create_engine(url, pool_pre_ping=True, future=True, connect_args=connect_args)
