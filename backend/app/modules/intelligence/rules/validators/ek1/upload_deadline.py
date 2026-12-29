"""BR-EK1-021 (M21) - upload deadline validator. Pure function, mode K.

S1 (docs/07 section 8.2): the student approval date must not be after the
revision upload date, and the internship start must be at least 20 CALENDAR days
(not workdays, no holidays/Saturdays removed here) after the upload date. The
upload date is the pinned, immutable revision event date (PinnedContext), never
the system clock. Approval validity is checked first; the end date (M12) does not
block this rule.
"""

from __future__ import annotations

import datetime

from ... import reasons
from ...contracts import (
    FieldObservation,
    ObservationState,
    PinnedContext,
    RuleCandidate,
    collect_evidence_ids,
    k_fail,
    k_pass,
    k_review,
)
from ...normalization import dates as norm

RULE_CODE: str = "BR-EK1-021"
VALIDATOR_KEY: str = "ek1.upload_deadline.v1"

_MINIMUM_NOTICE_DAYS: int = 20


def _review_reason(observation: FieldObservation) -> str:
    if observation.state is ObservationState.CONFLICT:
        return reasons.FIELD_CONFLICT
    return reasons.FIELD_UNREADABLE


def evaluate(
    approval_observation: FieldObservation,
    start_observation: FieldObservation,
    context: PinnedContext,
) -> RuleCandidate:
    """Evaluate the approval / start observations against the pinned upload date."""
    evidence = collect_evidence_ids(approval_observation, start_observation)

    uploaded = context.uploaded_date
    if uploaded is None:
        # No pinned upload date: the timing cannot be evaluated here.
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.DEPENDENCY_UNRESOLVED, evidence)

    # Approval validity is evaluated first (docs/07 section 8.2).
    if approval_observation.state is ObservationState.MISSING:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.APPROVAL_DATE_MISSING, evidence)
    if approval_observation.state in (ObservationState.UNREADABLE, ObservationState.CONFLICT):
        return k_review(RULE_CODE, VALIDATOR_KEY, _review_reason(approval_observation), evidence)

    approval_date = norm.parse_date(approval_observation.normalized_value or "")
    if approval_date is None:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.APPROVAL_DATE_INVALID, evidence)

    if approval_date > uploaded:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.APPROVAL_AFTER_UPLOAD, evidence)

    # The minimum-notice check needs a valid start date (M12 outcome is not a
    # prerequisite; only a readable, valid start value is).
    start_date = _valid_start(start_observation)
    if start_date is None:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.DEPENDENCY_UNRESOLVED, evidence)

    if (start_date - uploaded).days < _MINIMUM_NOTICE_DAYS:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.UPLOAD_TOO_LATE, evidence)

    return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)


def _valid_start(observation: FieldObservation) -> datetime.date | None:
    if observation.state is not ObservationState.PRESENT:
        return None
    return norm.parse_date(observation.normalized_value or "")
