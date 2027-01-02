"""FAQ assistant endpoint (ADR-0007): POST /api/v1/assistant/query.

Informational only: the reply is built from the local official corpus, cites its source,
refuses when it finds none, and never claims to be an official decision. The endpoint
carries no personal data. The question is never logged or echoed (KVKK). Identity is the
DEMO actor header like every other endpoint (Q-02 pending); any role may ask.

Guard order is deliberate: 401 (no actor), then 503 (no corpus configured), then body
validation (422), so an unconfigured server does not leak validation detail to anyone.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, Field, field_validator

from app.core.auth import Actor, AuthenticationError, DemoActorProvider
from app.modules.assistant.application.service import AssistantService


class AssistantQueryRequest(BaseModel):
    """A single stateless question (1-500 characters after trimming)."""

    question: str = Field(min_length=1, max_length=500)

    @field_validator("question")
    @classmethod
    def _not_blank(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("question must not be blank")
        return stripped


class SourceDTO(BaseModel):
    """One citation."""

    id: str
    label: str


class AssistantAnswerResponse(BaseModel):
    """Answer or refusal; both carry the disclaimer and name the generator and corpus."""

    answer: str
    sources: list[SourceDTO]
    refused: bool
    refusal_reason: str | None
    disclaimer: str
    generator: str
    corpus: str


def build_assistant_router(
    service: AssistantService | None, actor_provider: DemoActorProvider
) -> APIRouter:
    """Build the assistant router; ``service`` None means no corpus is configured (503)."""
    router = APIRouter(prefix="/api/v1", tags=["assistant"])

    def require_actor(
        x_demo_actor: str | None = Header(default=None, alias="X-Demo-Actor"),
    ) -> Actor:
        try:
            return actor_provider.authenticate(x_demo_actor)
        except AuthenticationError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"reason_code": exc.code},
            ) from exc

    def require_service(_actor: Actor = Depends(require_actor)) -> AssistantService:
        if service is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={"reason_code": "corpus_unavailable"},
            )
        return service

    @router.post("/assistant/query", response_model=AssistantAnswerResponse)
    def query(
        payload: AssistantQueryRequest,
        assistant: AssistantService = Depends(require_service),
    ) -> AssistantAnswerResponse:
        """Answer from the corpus with citations, or refuse. Always HTTP 200 on a valid call."""
        answer = assistant.ask(payload.question)
        return AssistantAnswerResponse(
            answer=answer.text,
            sources=[SourceDTO(id=s.chunk_id, label=s.label) for s in answer.sources],
            refused=answer.refusal is not None,
            refusal_reason=None if answer.refusal is None else answer.refusal.value,
            disclaimer=answer.disclaimer,
            generator=answer.generator,
            corpus=answer.corpus,
        )

    return router
