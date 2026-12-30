"""SQLAlchemy-backed audit repository (reduced docs/05 intelligence subset).

This is a deliberately reduced schema: ``audit_runs`` + ``audit_rule_results``
without the cross-context foreign keys of docs/05 section intelligence (revision,
rule pack, model profile, calendar), because those parent tables do not exist
yet. It is tested on in-memory SQLite; PostgreSQL namespacing (``intelligence.``),
JSONB, native uuid and Alembic migrations arrive in the DB-deployment slice.
"""
