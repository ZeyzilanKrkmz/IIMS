"""FastAPI application composition root.

Why: this module is the API entry point only. For the TASK-001 bootstrap slice
it wires a single liveness health route. Heavy concerns (PostgreSQL, the durable
job worker, OCR/VLM inference) are intentionally out of scope here and are
introduced in later tasks per docs/03 sections 3, 7 and 8.
"""

from __future__ import annotations

import datetime
import uuid

from fastapi import FastAPI
from pydantic import BaseModel

from app.api.v1.audits import build_audit_router
from app.core.config import Settings, get_settings
from app.modules.intelligence.adapters.in_memory_audit_repository import InMemoryAuditRepository
from app.modules.intelligence.adapters.sql.engine import build_engine
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.intelligence.application.ports import AuditRepository

__version__ = "0.1.0"


def _default_repository(settings: Settings) -> AuditRepository:
    """Pick the audit repository for the running environment.

    When ``IIMS_DATABASE_URL`` is set the app talks to that database through the
    SQLAlchemy adapter; the engine is lazy, so construction never connects and a
    down database surfaces only on first use. The schema is owned by Alembic, so
    this does NOT create tables. Otherwise the in-memory dev adapter is used.
    """
    if settings.database_url:
        return SqlAlchemyAuditRepository(build_engine(settings.database_url))
    return InMemoryAuditRepository()


class HealthResponse(BaseModel):
    """Liveness payload returned by the health endpoint."""

    status: str
    service: str
    version: str
    environment: str


def create_app(audit_repository: AuditRepository | None = None) -> FastAPI:
    """Build and configure the FastAPI application.

    Using a factory keeps construction explicit and testable: tests build an
    isolated app instance instead of importing shared global state. The audit
    repository is injectable so the same app runs over the in-memory adapter
    (default) or a SQLAlchemy-backed one, without the API layer changing.
    """
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version=__version__)

    # Compose the audit slice. The default in-memory repository is a dev/test
    # adapter (ADR-003 defers PostgreSQL); time and identity are injected so the
    # domain never reads the system clock directly.
    audit_service = AuditService(
        repository=audit_repository or _default_repository(settings),
        clock=lambda: datetime.datetime.now(datetime.UTC),
        id_factory=lambda: uuid.uuid4().hex,
    )
    app.include_router(build_audit_router(audit_service))

    @app.get("/health", response_model=HealthResponse, tags=["system"])
    def health() -> HealthResponse:
        """Return process liveness.

        Why liveness-only: the bootstrap backend must start and respond before
        PostgreSQL or the worker exist. Readiness (database and required
        dependencies) is a separate future endpoint per docs/03 section 13, so
        this route never claims the whole system is ready.
        """
        current = get_settings()
        return HealthResponse(
            status="ok",
            service=current.app_name,
            version=__version__,
            environment=current.environment,
        )

    return app


app = create_app()
