"""Reject-by-default transition table (docs/04 sections 3, 5).

A transition exists only if it is listed here; anything else is INVALID_TRANSITION.
This slice wires the pre-internship core only. ApplyReviewDecision's target depends
on the chosen decision, so it is resolved separately.
"""

from __future__ import annotations

from .commands import ApplyReviewDecision, Command, CommandKind
from .errors import InvalidTransitionError
from .models import ApplicationStatus, ReviewDecision

# (command kind without a decision) -> {from_status: to_status}
_SIMPLE_TRANSITIONS: dict[CommandKind, dict[ApplicationStatus, ApplicationStatus]] = {
    CommandKind.SUBMIT: {ApplicationStatus.DRAFT: ApplicationStatus.SUBMITTED},
    CommandKind.START_VALIDATION: {ApplicationStatus.SUBMITTED: ApplicationStatus.VALIDATING},
    CommandKind.FINALIZE_VALIDATION: {
        ApplicationStatus.VALIDATING: ApplicationStatus.REVIEW_PENDING
    },
}

# ApplyReviewDecision is only legal from REVIEW_PENDING; target by decision.
_DECISION_TARGETS: dict[ReviewDecision, ApplicationStatus] = {
    ReviewDecision.APPROVE: ApplicationStatus.APPROVED,
    ReviewDecision.REJECT: ApplicationStatus.REJECTED,
    ReviewDecision.REQUEST_REVISION: ApplicationStatus.REVISION_REQUIRED,
}


def resolve_transition(status: ApplicationStatus, command: Command) -> ApplicationStatus:
    """Return the target status for ``command`` from ``status`` or raise.

    CreateApplication has no from-state and is handled by the command handler, so
    it is rejected here if passed.
    """
    if isinstance(command, ApplyReviewDecision):
        if status is not ApplicationStatus.REVIEW_PENDING:
            raise InvalidTransitionError(f"decision not allowed from {status.value}")
        return _DECISION_TARGETS[command.decision]

    table = _SIMPLE_TRANSITIONS.get(command.KIND)
    if table is None or status not in table:
        raise InvalidTransitionError(f"{command.KIND.value} not allowed from {status.value}")
    return table[status]
