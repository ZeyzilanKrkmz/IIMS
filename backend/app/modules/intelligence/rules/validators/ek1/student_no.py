"""BR-EK1-001 (M1) - student number validator. Pure function, mode K.

S1: 12 digits in the pattern YYYY13709NNN; entry year between 2015 and the
evaluation year, inclusive. The evaluation year comes from the pinned context,
never the system clock.
"""

from __future__ import annotations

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
from ...normalization import student_no as norm

RULE_CODE: str = "BR-EK1-001"
VALIDATOR_KEY: str = "ek1.student_no.v1"

_MIN_ENTRY_YEAR: int = 2015


def evaluate(observation: FieldObservation, context: PinnedContext) -> RuleCandidate:
    """Evaluate the student-number observation into a K candidate.

    MISSING is a decided FAIL (required field). UNREADABLE / CONFLICT go to
    NEEDS_REVIEW and are never coerced to PASS or FAIL. A PRESENT value is
    checked for the fixed format and then for the entry-year window.
    """
    evidence = collect_evidence_ids(observation)

    if observation.state is ObservationState.MISSING:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.STUDENT_NO_MISSING, evidence)
    if observation.state is ObservationState.UNREADABLE:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_CONFLICT, evidence)

    value = observation.normalized_value or ""
    if not norm.is_well_formed(value):
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.STUDENT_NO_FORMAT, evidence)

    year = norm.entry_year(value)
    if not (_MIN_ENTRY_YEAR <= year <= context.evaluation_year):
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.STUDENT_NO_YEAR, evidence)

    return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
