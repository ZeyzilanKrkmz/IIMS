"""BR-EK1-012 (M12) - internship date order validator. Pure function, mode K.

S1: start and end dates both present and valid, with start strictly before end.
A genuinely invalid calendar date is a decided FAIL (docs/07: explicit invalid
fails); an unreadable field goes to NEEDS_REVIEW. A proven invalid date wins
over an unknown one (AND semantics, docs/07 section 4.3).
"""

from __future__ import annotations

import datetime

from ... import reasons
from ...contracts import (
    FieldObservation,
    ObservationState,
    RuleCandidate,
    collect_evidence_ids,
    k_fail,
    k_pass,
    k_review,
)
from ...normalization import dates as norm

RULE_CODE: str = "BR-EK1-012"
VALIDATOR_KEY: str = "ek1.date_order.v1"


def _classify(observation: FieldObservation) -> tuple[str, datetime.date | None]:
    if observation.state is ObservationState.MISSING:
        return ("MISSING", None)
    if observation.state in (ObservationState.UNREADABLE, ObservationState.CONFLICT):
        return ("UNKNOWN", None)
    parsed = norm.parse_date(observation.normalized_value or "")
    if parsed is None:
        return ("INVALID", None)
    return ("OK", parsed)


def evaluate(
    start_observation: FieldObservation,
    end_observation: FieldObservation,
) -> RuleCandidate:
    """Evaluate the start/end date pair into one K candidate."""
    evidence = collect_evidence_ids(start_observation, end_observation)

    start_status, start_date = _classify(start_observation)
    end_status, end_date = _classify(end_observation)
    statuses = (start_status, end_status)

    if "MISSING" in statuses:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.INTERNSHIP_DATE_MISSING, evidence)
    if "INVALID" in statuses:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.INTERNSHIP_DATE_INVALID, evidence)
    if "UNKNOWN" in statuses:
        conflict = ObservationState.CONFLICT in (
            start_observation.state,
            end_observation.state,
        )
        reason = reasons.FIELD_CONFLICT if conflict else reasons.FIELD_UNREADABLE
        return k_review(RULE_CODE, VALIDATOR_KEY, reason, evidence)

    # Both dates are real; mypy sees these are not None at this point.
    assert start_date is not None and end_date is not None
    if start_date < end_date:
        return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
    return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.INTERNSHIP_DATE_ORDER, evidence)
