"""Workflow REST endpoints (docs/03 section 10, docs/04 sections 5 and 10).

These expose the command side of the internship application lifecycle (BC-03/BC-06):
each endpoint maps one-to-one to a workflow command and runs through the same
reject-by-default handler (authorize -> idempotency -> load -> object-scope ->
version -> transition -> guard -> compare-and-set). A single owner-scoped read
(``GET /applications/{id}``) is exposed through a separate query service; it reuses
the same D4 authorization and safe denial and mutates nothing.

SECURITY NOTE (honest, dev-only): identity is resolved from a plain ``X-Demo-Actor``
header through the DEMO provider (BC-01). There is no password, signature or session
and no real login (Q-02 pending); this is explicitly a development gate, not a
permissive stub pretending to be production authentication.

SAFE DENIAL: a command against a missing or non-owned application is rejected with
403 FORBIDDEN, never 404, because the handler must not reveal whether a resource
exists or whose it is (docs/04 section 10, no cross-owner information leak). This is
intentionally different from the audit API, whose runs carry no ownership.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException, Response, status
from pydantic import BaseModel, Field

from app.core.auth import (
    Actor,
    AuthenticationError,
    AuthorizationError,
    DemoActorProvider,
)
from app.modules.workflow.application.command_handler import (
    CommandResult,
    WorkflowCommandHandler,
)
from app.modules.workflow.application.query_service import ApplicationQueryService
from app.modules.workflow.commands import (
    ApplyReviewDecision,
    Command,
    CreateApplication,
    FinalizeValidation,
    StartValidation,
    SubmitApplication,
)
from app.modules.workflow.errors import WorkflowError
from app.modules.workflow.models import Application, CommissionReview, ReviewDecision


class CreateApplicationRequest(BaseModel):
    """Create a DRAFT application owned by the authenticated actor (TR-01)."""

    idempotency_key: str = Field(min_length=1, max_length=200)
    application_id: str = Field(min_length=1, max_length=100)
    internship_type: str | None = Field(default=None, max_length=100)
    organization_name: str | None = Field(default=None, max_length=200)


class TransitionRequest(BaseModel):
    """A state-changing command carrying the version the caller believes is current."""

    idempotency_key: str = Field(min_length=1, max_length=200)
    expected_version: int = Field(ge=1)


class DecisionRequest(BaseModel):
    """Apply an authorized commission decision (TR-05/07/08)."""

    idempotency_key: str = Field(min_length=1, max_length=200)
    expected_version: int = Field(ge=1)
    review_id: str = Field(min_length=1, max_length=100)
    decision: ReviewDecision
    reason: str = Field(min_length=1, max_length=1000)


class ReviewDTO(BaseModel):
    """One authorized human decision over a specific application version."""

    review_id: str
    application_version: int
    decided_by: str
    decision: str
    reason: str
    decided_at: str


class ApplicationResponse(BaseModel):
    """Application aggregate state as returned over HTTP.

    Carries the machine-independent lifecycle only; APPROVED is reached solely via
    an authorized CommissionReview, never from an AuditRun outcome (INV-16).
    """

    application_id: str
    owner_id: str
    status: str
    version: int
    created_at: str
    internship_type: str | None
    organization_name: str | None
    submitted_at: str | None
    reviews: list[ReviewDTO]


def _review_dto(review: CommissionReview) -> ReviewDTO:
    return ReviewDTO(
        review_id=review.review_id,
        application_version=review.application_version,
        decided_by=review.decided_by,
        decision=review.decision.value,
        reason=review.reason,
        decided_at=review.decided_at.isoformat(),
    )


def _application_response(application: Application) -> ApplicationResponse:
    return ApplicationResponse(
        application_id=application.application_id,
        owner_id=application.owner_id,
        status=application.status.value,
        version=application.version,
        created_at=application.created_at.isoformat(),
        internship_type=application.internship_type,
        organization_name=application.organization_name,
        submitted_at=None
        if application.submitted_at is None
        else application.submitted_at.isoformat(),
        reviews=[_review_dto(review) for review in application.reviews],
    )


def build_workflow_router(
    handler: WorkflowCommandHandler,
    actor_provider: DemoActorProvider,
    query_service: ApplicationQueryService,
) -> APIRouter:
    """Build the workflow router bound to a handler, identity provider and reader.

    The ``query_service`` must share the handler's repository so a read observes
    what the commands have written.
    """
    router = APIRouter(prefix="/api/v1", tags=["applications"])

    def require_actor(
        x_demo_actor: str | None = Header(default=None, alias="X-Demo-Actor"),
    ) -> Actor:
        """Resolve the DEMO actor from the dev header or reject with 401."""
        try:
            return actor_provider.authenticate(x_demo_actor)
        except AuthenticationError as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail={"reason_code": exc.code},
            ) from exc

    def execute(command: Command) -> CommandResult:
        """Run a command and translate domain denials to stable HTTP status codes.

        AuthorizationError (including the safe denial for a missing/non-owned
        resource) maps to 403; every other workflow denial (stale version, reused
        idempotency key, illegal transition, blocked guard) maps to 409 Conflict and
        carries its stable reason code.
        """
        try:
            return handler.handle(command)
        except AuthorizationError as exc:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"reason_code": exc.code},
            ) from exc
        except WorkflowError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"reason_code": exc.code},
            ) from exc

    @router.post("/applications", response_model=ApplicationResponse)
    def create_application(
        payload: CreateApplicationRequest,
        response: Response,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """Create (or idempotently return) a DRAFT application.

        Returns 201 for a new application and 200 when the idempotency key already
        has a stored outcome.
        """
        result = execute(
            CreateApplication(
                actor=actor,
                idempotency_key=payload.idempotency_key,
                application_id=payload.application_id,
                internship_type=payload.internship_type,
                organization_name=payload.organization_name,
            )
        )
        response.status_code = status.HTTP_200_OK if result.replayed else status.HTTP_201_CREATED
        return _application_response(result.application)

    @router.post("/applications/{application_id}/submit", response_model=ApplicationResponse)
    def submit_application(
        application_id: str,
        payload: TransitionRequest,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """DRAFT -> SUBMITTED (owner only)."""
        result = execute(
            SubmitApplication(
                actor=actor,
                idempotency_key=payload.idempotency_key,
                application_id=application_id,
                expected_version=payload.expected_version,
            )
        )
        return _application_response(result.application)

    @router.post(
        "/applications/{application_id}/validation/start",
        response_model=ApplicationResponse,
    )
    def start_validation(
        application_id: str,
        payload: TransitionRequest,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """SUBMITTED -> VALIDATING (coordinator). State-only; not coupled to the audit."""
        result = execute(
            StartValidation(
                actor=actor,
                idempotency_key=payload.idempotency_key,
                application_id=application_id,
                expected_version=payload.expected_version,
            )
        )
        return _application_response(result.application)

    @router.post(
        "/applications/{application_id}/validation/finalize",
        response_model=ApplicationResponse,
    )
    def finalize_validation(
        application_id: str,
        payload: TransitionRequest,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """VALIDATING -> REVIEW_PENDING (coordinator). State-only; no auto-approval."""
        result = execute(
            FinalizeValidation(
                actor=actor,
                idempotency_key=payload.idempotency_key,
                application_id=application_id,
                expected_version=payload.expected_version,
            )
        )
        return _application_response(result.application)

    @router.post("/applications/{application_id}/decision", response_model=ApplicationResponse)
    def apply_decision(
        application_id: str,
        payload: DecisionRequest,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """REVIEW_PENDING -> APPROVED | REJECTED | REVISION_REQUIRED (authorized human)."""
        result = execute(
            ApplyReviewDecision(
                actor=actor,
                idempotency_key=payload.idempotency_key,
                application_id=application_id,
                expected_version=payload.expected_version,
                review_id=payload.review_id,
                decision=payload.decision,
                reason=payload.reason,
            )
        )
        return _application_response(result.application)

    @router.get("/applications/{application_id}", response_model=ApplicationResponse)
    def read_application(
        application_id: str,
        actor: Actor = Depends(require_actor),
    ) -> ApplicationResponse:
        """Return the actor's own application (owner-scoped read).

        SAFE DENIAL: a missing or non-owned application - and an actor whose role
        lacks the read permission - all map to 403 FORBIDDEN, never 404, so a read
        never discloses whether an application exists or whose it is. This mirrors
        the command side exactly.
        """
        try:
            application = query_service.get_for_actor(actor, application_id)
        except AuthorizationError as exc:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={"reason_code": exc.code},
            ) from exc
        return _application_response(application)

    return router
