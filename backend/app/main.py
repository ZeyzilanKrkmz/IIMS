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

from app.api.v1.applications import build_workflow_router
from app.api.v1.audits import build_audit_router
from app.core.auth import DemoActorProvider
from app.core.config import Settings, get_settings
from app.modules.intelligence.adapters.in_memory_audit_repository import InMemoryAuditRepository
from app.modules.intelligence.adapters.sql.engine import build_engine
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.intelligence.application.ports import AuditRepository
from app.modules.workflow.adapters.in_memory_application_repository import (
    InMemoryApplicationRepository,
    InMemoryIdempotencyStore,
)
from app.modules.workflow.adapters.sql.sqlalchemy_application_repository import (
    SqlAlchemyApplicationRepository,
    SqlAlchemyIdempotencyStore,
)
from app.modules.workflow.application.command_handler import WorkflowCommandHandler
from app.modules.workflow.application.ports import ApplicationRepository, IdempotencyStore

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


def _build_workflow_handler(settings: Settings) -> WorkflowCommandHandler:
    """Build the workflow command handler for the running environment.

    Mirrors the audit repository selection: when ``IIMS_DATABASE_URL`` is set the
    handler persists through the SQLAlchemy adapters (real compare-and-set), else it
    uses the in-memory dev adapters. The engine is lazy and the schema is owned by
    Alembic, so construction neither connects nor creates tables. Time is injected so
    the domain never reads the system clock directly.
    """
    if settings.database_url:
        engine = build_engine(settings.database_url)
        repository: ApplicationRepository = SqlAlchemyApplicationRepository(engine)
        idempotency: IdempotencyStore = SqlAlchemyIdempotencyStore(engine)
    else:
        repository = InMemoryApplicationRepository()
        idempotency = InMemoryIdempotencyStore()
    return WorkflowCommandHandler(
        repository=repository,
        idempotency=idempotency,
        clock=lambda: datetime.datetime.now(datetime.UTC),
    )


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

    # Compose the workflow (BC-03/BC-06) command slice. Identity is the DEMO provider
    # (dev-only, no real login; Q-02 pending). The handler is reject-by-default and
    # keeps the machine audit and the human decision structurally separate.
    workflow_handler = _build_workflow_handler(settings)
    app.include_router(build_workflow_router(workflow_handler, DemoActorProvider()))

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
