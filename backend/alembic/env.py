"""Alembic migration environment for the IIMS backend.

The database URL is taken from a CLI/ini override if present (tests set this to a
throwaway SQLite URL), otherwise from app config (``IIMS_DATABASE_URL``). It is
never hardcoded here, so no secret lives in the repository. ``target_metadata`` is
the reduced audit schema, the same metadata the SQLAlchemy adapter maps, so
autogenerate and the hand-written migration stay in step.
"""

from __future__ import annotations

from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool

from alembic import context
from app.core.config import get_settings
from app.modules.intelligence.adapters.sql.tables import metadata as audit_metadata
from app.modules.workflow.adapters.sql.tables import metadata as workflow_metadata

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Both module schemas, so autogenerate sees the whole database. Migrations are
# hand-written, so order here does not matter.
target_metadata = [audit_metadata, workflow_metadata]


def _database_url() -> str:
    """Resolve the migration URL: ini/CLI override first, then app config."""
    override = config.get_main_option("sqlalchemy.url")
    if override:
        return override
    settings = get_settings()
    if settings.database_url:
        return settings.database_url
    raise RuntimeError(
        "No database URL for migrations: set IIMS_DATABASE_URL or pass sqlalchemy.url."
    )


def run_migrations_offline() -> None:
    """Emit SQL for the URL without a live connection (`alembic upgrade --sql`)."""
    context.configure(
        url=_database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        compare_type=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations against a live connection."""
    section = config.get_section(config.config_ini_section) or {}
    section["sqlalchemy.url"] = _database_url()
    connectable = engine_from_config(section, prefix="sqlalchemy.", poolclass=pool.NullPool)
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
