"""FastAPI application composition root.

Why: this module is the API entry point only. For the TASK-001 bootstrap slice
it wires a single liveness health route. Heavy concerns (PostgreSQL, the durable
job worker, OCR/VLM inference) are intentionally out of scope here and are
introduced in later tasks per docs/03 sections 3, 7 and 8.
"""

from __future__ import annotations

import datetime
import uuid
from pathlib import Path

import sqlalchemy as sa
from fastapi import FastAPI, Response
from pydantic import BaseModel

from app.api.v1.applications import build_workflow_router
from app.api.v1.assistant import build_assistant_router
from app.api.v1.audits import build_audit_router
from app.core.auth import DemoActorProvider
from app.core.config import Settings, get_settings
from app.core.readiness import evaluate_readiness
from app.modules.assistant.adapters.bm25_retriever import Bm25Retriever
from app.modules.assistant.adapters.mock_generator import MockExtractiveGenerator
from app.modules.assistant.application.service import AssistantService
from app.modules.assistant.corpus.store import load_corpus
from app.modules.intelligence.adapters.in_memory_audit_repository import InMemoryAuditRepository
from app.modules.intelligence.adapters.sql.engine import build_engine
from app.modules.intelligence.adapters.sql.sqlalchemy_audit_repository import (
    SqlAlchemyAuditRepository,
)
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.intelligence.application.ports import AuditRepository
from app.modules.workflow.adapters.demo_assignment_provider import DemoAssignmentProvider
from app.modules.workflow.adapters.in_memory_application_repository import (
    InMemoryApplicationRepository,
    InMemoryIdempotencyStore,
)
from app.modules.workflow.adapters.sql.sqlalchemy_application_repository import (
    SqlAlchemyApplicationRepository,
    SqlAlchemyIdempotencyStore,
)
from app.modules.workflow.application.command_handler import WorkflowCommandHandler
from app.modules.workflow.application.ports import (
    ApplicationRepository,
    AssignmentProvider,
    IdempotencyStore,
)
from app.modules.workflow.application.query_service import ApplicationQueryService

__version__ = "0.1.0"


def _build_engine(settings: Settings) -> sa.Engine | None:
    """Build the one SQLAlchemy engine for this app, or None for the dev adapter.

    Built once and shared by the audit store, the workflow handler and the
    readiness probe, so the app opens a single pool instead of one per concern.
    When ``IIMS_DATABASE_URL`` is unset the app runs on the in-memory dev adapters
    and there is no engine. The engine is lazy (construction never connects) and the
    schema is owned by Alembic, so this never creates tables.
    """
    if settings.database_url:
        return build_engine(settings.database_url)
    return None


def _audit_repository(engine: sa.Engine | None) -> AuditRepository:
    """Pick the audit repository: SQLAlchemy when an engine exists, else in-memory."""
    if engine is not None:
        return SqlAlchemyAuditRepository(engine)
    return InMemoryAuditRepository()


def _build_assistant(settings: Settings) -> AssistantService | None:
    """Build the FAQ assistant from the local corpus file, or None when none is configured.

    A path that is SET but unreadable or malformed raises ``CorpusError`` at start-up:
    a misconfigured corpus must not silently degrade into "no assistant". Retrieval and
    generation are the DEMO/MOCK adapters of ADR-0007 until a real local model (Q-07) is
    chosen; both sit behind ports, so that swap does not touch this function's callers.
    """
    if settings.assistant_corpus_path is None:
        return None
    corpus = load_corpus(Path(settings.assistant_corpus_path))
    return AssistantService(Bm25Retriever(corpus.chunks), MockExtractiveGenerator(), corpus.name)


def _build_workflow(
    engine: sa.Engine | None,
    assignments: AssignmentProvider,
) -> tuple[WorkflowCommandHandler, ApplicationQueryService]:
    """Build the workflow command handler and the read-side query service.

    Mirrors the audit repository selection: with an engine both share the SQLAlchemy
    adapters (real compare-and-set), else the in-memory dev adapters. The handler and
    the query service share ONE repository instance so a read observes what the
    commands have written. Time is injected so the domain never reads the system
    clock directly. The assignment provider (Q-02, ADR-0006) is DEMO and is not SQL
    backed this slice: assignment persistence is a Layer 2 concern, so the read path
    carries the mechanism while the official policy stays pending.
    """
    if engine is not None:
        repository: ApplicationRepository = SqlAlchemyApplicationRepository(engine)
        idempotency: IdempotencyStore = SqlAlchemyIdempotencyStore(engine)
    else:
        repository = InMemoryApplicationRepository()
        idempotency = InMemoryIdempotencyStore()
    handler = WorkflowCommandHandler(
        repository=repository,
        idempotency=idempotency,
        clock=lambda: datetime.datetime.now(datetime.UTC),
    )
    return handler, ApplicationQueryService(repository, assignments)


class HealthResponse(BaseModel):
    """Liveness payload returned by the health endpoint."""

    status: str
    service: str
    version: str
    environment: str


class ReadinessCheckResponse(BaseModel):
    """One dependency's readiness outcome in the readiness payload."""

    name: str
    status: str
    detail: str


class ReadinessResponse(BaseModel):
    """Readiness payload: overall status plus one entry per checked dependency."""

    status: str
    checks: list[ReadinessCheckResponse]


def create_app(
    audit_repository: AuditRepository | None = None,
    assignment_provider: AssignmentProvider | None = None,
    assistant_service: AssistantService | None = None,
) -> FastAPI:
    """Build and configure the FastAPI application.

    Using a factory keeps construction explicit and testable: tests build an
    isolated app instance instead of importing shared global state. The audit
    repository is injectable so the same app runs over the in-memory adapter
    (default) or a SQLAlchemy-backed one, without the API layer changing. The
    assignment provider (Q-02, ADR-0006) is injectable the same way so a test can
    pre-seed synthetic assignments; the default DEMO provider starts empty, so no
    coordinator or commission actor can read any application until one is assigned.
    """
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version=__version__)

    # FAQ assistant (ADR-0007): injected in tests, otherwise built from the local corpus
    # file when IIMS_ASSISTANT_CORPUS_PATH is set; None makes the endpoint answer 503.
    assistant = assistant_service if assistant_service is not None else _build_assistant(settings)

    # One engine per app, shared by every persistence concern and the readiness
    # probe. None when no database is configured (in-memory dev adapters).
    engine = _build_engine(settings)

    # Compose the audit slice. The default in-memory repository is a dev/test
    # adapter (ADR-003 defers PostgreSQL); time and identity are injected so the
    # domain never reads the system clock directly.
    audit_service = AuditService(
        repository=audit_repository or _audit_repository(engine),
        clock=lambda: datetime.datetime.now(datetime.UTC),
        id_factory=lambda: uuid.uuid4().hex,
    )
    app.include_router(build_audit_router(audit_service))

    # Compose the workflow (BC-03/BC-06) command slice. Identity is the DEMO provider
    # (dev-only, no real login; Q-02 pending). The handler is reject-by-default and
    # keeps the machine audit and the human decision structurally separate.
    workflow_handler, workflow_query = _build_workflow(
        engine, assignment_provider or DemoAssignmentProvider()
    )
    app.include_router(build_workflow_router(workflow_handler, DemoActorProvider(), workflow_query))
    app.include_router(build_assistant_router(assistant, DemoActorProvider()))

    @app.get("/health", response_model=HealthResponse, tags=["system"])
    def health() -> HealthResponse:
        """Return process liveness.

        Why liveness-only: the bootstrap backend must start and respond before
        PostgreSQL or the worker exist. Readiness (database and required
        dependencies) is the separate ``/ready`` endpoint per docs/03 section 13,
        so this route never claims the whole system is ready and never fails just
        because a dependency is down.
        """
        current = get_settings()
        return HealthResponse(
            status="ok",
            service=current.app_name,
            version=__version__,
            environment=current.environment,
        )

    @app.get("/ready", response_model=ReadinessResponse, tags=["system"])
    def ready(response: Response) -> ReadinessResponse:
        """Return readiness: a real probe of the configured dependencies.

        Returns 200 when ready and 503 when not, the convention an orchestrator's
        readiness probe expects. Today the only dependency is the database; the
        durable worker and the AI/VLM runtime are a separate capability (docs/03
        section 13) and are not asserted here. The database probe runs ``SELECT 1``
        and reports failures by error class only, so the DSN never leaks.
        """
        report = evaluate_readiness(engine)
        if not report.ready:
            response.status_code = 503
        return ReadinessResponse(
            status=report.status,
            checks=[
                ReadinessCheckResponse(name=c.name, status=c.status, detail=c.detail)
                for c in report.checks
            ],
        )

    return app


app = create_app()
