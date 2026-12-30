"""Audit REST endpoints (docs/03 section 10 example resources).

These expose the MACHINE audit result only; the commission/human decision is a
separate resource in a later slice (ADR-012). An audit is created from a named
synthetic MOCK document because real document ingestion (the documents bounded
context) does not exist yet.

SECURITY GAP (honest, not simulated): authentication and authorization (BC-01)
are NOT implemented in this slice, so these endpoints are unauthenticated and
for local/dev use only. The per-endpoint identity + resource-ownership checks
required by docs/03 section 10 are a later slice; this is recorded as a known
gap rather than faked with a permissive stub.
"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Response, status
from pydantic import BaseModel, Field

from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.application.audit_service import AuditService
from app.modules.intelligence.application.models import AuditRun
from app.modules.intelligence.rules.contracts import RuleCandidate


class CreateAuditRequest(BaseModel):
    """Request to evaluate a named synthetic MOCK document."""

    request_key: str = Field(min_length=1, max_length=200)
    fixture: str = Field(min_length=1, max_length=100)


class AuditRunResponse(BaseModel):
    """Machine-run header; carries no human decision."""

    run_id: str
    request_key: str
    status: str
    created_at: str
    rule_pack_version: str
    source: str
    rule_count: int


class RuleResultDTO(BaseModel):
    """One ledger row as returned over HTTP."""

    rule_code: str
    mode: str
    disposition: str
    decision: str | None
    reason_code: str
    reason_version: str
    safe_explanation: str | None
    evidence_ref_ids: list[str]


class AuditResultsResponse(BaseModel):
    """Full ledger for one run in canonical manifest order."""

    run_id: str
    status: str
    rule_pack_version: str
    results: list[RuleResultDTO]


def _run_header(run: AuditRun) -> AuditRunResponse:
    return AuditRunResponse(
        run_id=run.run_id,
        request_key=run.request_key,
        status=run.status.value,
        created_at=run.created_at.isoformat(),
        rule_pack_version=run.rule_pack_version,
        source=run.source,
        rule_count=len(run.ledger),
    )


def _result_dto(candidate: RuleCandidate) -> RuleResultDTO:
    return RuleResultDTO(
        rule_code=candidate.rule_code,
        mode=candidate.mode,
        disposition=candidate.disposition.value,
        decision=None if candidate.decision is None else candidate.decision.value,
        reason_code=candidate.reason_code,
        reason_version=candidate.reason_version,
        safe_explanation=candidate.safe_explanation,
        evidence_ref_ids=list(candidate.evidence_ref_ids),
    )


def build_audit_router(service: AuditService) -> APIRouter:
    """Build the audit router bound to a specific application service instance."""
    router = APIRouter(prefix="/api/v1", tags=["audits"])

    @router.post("/audits", response_model=AuditRunResponse)
    def create_audit(payload: CreateAuditRequest, response: Response) -> AuditRunResponse:
        """Create (or idempotently return) an audit run for a MOCK fixture.

        Returns 201 for a new run and 200 when the request key already has one.
        """
        document = get_mock_document(payload.fixture)
        if document is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"reason_code": "UNKNOWN_FIXTURE", "fixture": payload.fixture},
            )
        existed = service.find_by_request_key(payload.request_key) is not None
        run = service.request_audit(document, payload.request_key, source="MOCK")
        response.status_code = status.HTTP_200_OK if existed else status.HTTP_201_CREATED
        return _run_header(run)

    @router.get("/audits/{run_id}", response_model=AuditRunResponse)
    def get_audit(run_id: str) -> AuditRunResponse:
        run = service.get_run(run_id)
        if run is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"reason_code": "RUN_NOT_FOUND"},
            )
        return _run_header(run)

    @router.get("/audits/{run_id}/results", response_model=AuditResultsResponse)
    def get_audit_results(run_id: str) -> AuditResultsResponse:
        run = service.get_run(run_id)
        if run is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail={"reason_code": "RUN_NOT_FOUND"},
            )
        return AuditResultsResponse(
            run_id=run.run_id,
            status=run.status.value,
            rule_pack_version=run.rule_pack_version,
            results=[_result_dto(candidate) for candidate in run.ledger],
        )

    return router
