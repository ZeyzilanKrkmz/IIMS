"""Internship lifecycle aggregate (BC-03) and commission decision (BC-06).

The ``Application`` is immutable: every transition returns a NEW value with an
incremented ``version`` (optimistic concurrency, docs/04 section 9). It is a
separate bounded context from the machine ``AuditRun``; an application reaches
APPROVED only through an authorized ``CommissionReview`` decision, never because
the AI result was all-PASS (INV-16, docs/04 section 8).

Status values mirror docs/02 section 7.1 (13 states). This slice wires only the
pre-internship core (DRAFT..REJECTED); ADMIN_PENDING and later states exist in the
enum for fidelity but have no transitions yet (later slices, Q-02 pending).
"""

from __future__ import annotations

import datetime
from dataclasses import dataclass, field
from enum import StrEnum


class ApplicationStatus(StrEnum):
    """Root application status (docs/02 section 7.1)."""

    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    VALIDATING = "VALIDATING"
    REVIEW_PENDING = "REVIEW_PENDING"
    REVISION_REQUIRED = "REVISION_REQUIRED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    # Below: defined for fidelity to docs/02 section 7.1; no transitions this slice.
    ADMIN_PENDING = "ADMIN_PENDING"
    ACTIVE = "ACTIVE"
    CHANGE_REQUESTED = "CHANGE_REQUESTED"
    POST_INTERNSHIP_REVIEW = "POST_INTERNSHIP_REVIEW"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class ReviewDecision(StrEnum):
    """Commission decision options (docs/04 WF-04, proposed)."""

    APPROVE = "APPROVE"
    REJECT = "REJECT"
    REQUEST_REVISION = "REQUEST_REVISION"


@dataclass(frozen=True)
class CommissionReview:
    """One authorized human decision over a specific application version.

    ``application_version`` records which version was reviewed, so a decision made
    against a stale snapshot can be rejected (docs/04 section 9, STALE_REVIEW). The
    reason is a safe, localizable string and carries no PII.
    """

    review_id: str
    application_id: str
    application_version: int
    decided_by: str
    decision: ReviewDecision
    reason: str
    decided_at: datetime.datetime


@dataclass(frozen=True)
class Application:
    """Immutable internship application aggregate (BC-03)."""

    application_id: str
    owner_id: str
    status: ApplicationStatus
    version: int
    created_at: datetime.datetime
    internship_type: str | None = None
    organization_name: str | None = None
    submitted_at: datetime.datetime | None = None
    reviews: tuple[CommissionReview, ...] = field(default_factory=tuple)
