"""FastAPI application composition root.

Why: this module is the API entry point only. For the TASK-001 bootstrap slice
it wires a single liveness health route. Heavy concerns (PostgreSQL, the durable
job worker, OCR/VLM inference) are intentionally out of scope here and are
introduced in later tasks per docs/03 sections 3, 7 and 8.
"""

from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel

from app.core.config import get_settings

__version__ = "0.1.0"


class HealthResponse(BaseModel):
    """Liveness payload returned by the health endpoint."""

    status: str
    service: str
    version: str
    environment: str


def create_app() -> FastAPI:
    """Build and configure the FastAPI application.

    Using a factory keeps construction explicit and testable: tests build an
    isolated app instance instead of importing shared global state.
    """
    settings = get_settings()
    app = FastAPI(title=settings.app_name, version=__version__)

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
