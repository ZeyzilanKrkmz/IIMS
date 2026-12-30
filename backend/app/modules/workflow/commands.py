"""Workflow commands: requests to change an application (docs/04 section 5).

A command is an intent, not a fact; the handler accepts or rejects it. Each command
carries the authenticated ``actor``, an ``idempotency_key`` (G-17) and, except for
creation, the ``expected_version`` the caller believes is current (G-02). Commands
are immutable value objects.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum
from typing import ClassVar

from app.core.auth import Actor

from .models import ReviewDecision


class CommandKind(StrEnum):
    """Discriminator used by the transition table."""

    CREATE = "CREATE"
    SUBMIT = "SUBMIT"
    START_VALIDATION = "START_VALIDATION"
    FINALIZE_VALIDATION = "FINALIZE_VALIDATION"
    APPLY_DECISION = "APPLY_DECISION"


@dataclass(frozen=True)
class CreateApplication:
    """TR-01: create a DRAFT application owned by the actor."""

    KIND: ClassVar[CommandKind] = CommandKind.CREATE
    actor: Actor
    idempotency_key: str
    application_id: str
    internship_type: str | None = None
    organization_name: str | None = None


@dataclass(frozen=True)
class SubmitApplication:
    """TR-02: DRAFT -> SUBMITTED (owner only)."""

    KIND: ClassVar[CommandKind] = CommandKind.SUBMIT
    actor: Actor
    idempotency_key: str
    application_id: str
    expected_version: int


@dataclass(frozen=True)
class StartValidation:
    """TR-03: SUBMITTED -> VALIDATING (coordinator). State-only this slice."""

    KIND: ClassVar[CommandKind] = CommandKind.START_VALIDATION
    actor: Actor
    idempotency_key: str
    application_id: str
    expected_version: int


@dataclass(frozen=True)
class FinalizeValidation:
    """TR-04: VALIDATING -> REVIEW_PENDING (coordinator). State-only this slice.

    Not coupled to the AuditRun/worker yet: it moves state regardless of any audit
    outcome, which is exactly why an all-PASS audit still cannot auto-approve.
    """

    KIND: ClassVar[CommandKind] = CommandKind.FINALIZE_VALIDATION
    actor: Actor
    idempotency_key: str
    application_id: str
    expected_version: int


@dataclass(frozen=True)
class ApplyReviewDecision:
    """TR-05/07/08: REVIEW_PENDING -> REVISION_REQUIRED | APPROVED | REJECTED."""

    KIND: ClassVar[CommandKind] = CommandKind.APPLY_DECISION
    actor: Actor
    idempotency_key: str
    application_id: str
    expected_version: int
    review_id: str
    decision: ReviewDecision
    reason: str


# Commands that act on an existing aggregate (carry expected_version); creation is
# separate because it has no from-state and no prior version.
TransitionCommand = SubmitApplication | StartValidation | FinalizeValidation | ApplyReviewDecision

Command = CreateApplication | TransitionCommand
