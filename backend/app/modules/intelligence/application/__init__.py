"""Application layer for the intelligence module (docs/03 section 4).

Use cases orchestrate the pure rule engine and persist an immutable audit run.
This layer owns no HTTP or ORM detail: it depends only on typed ports, so the
in-memory adapter used today can be swapped for PostgreSQL in a later slice
without touching the use case.
"""
