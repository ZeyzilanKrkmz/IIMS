"""BR-EK1-002 (M2) - student name validator. Pure function, mode K.

S1: non-empty; only letters (Turkish included) and spaces; at least two words;
each word at least two letters. Invalid punctuation or digits are never removed
to make the value pass.
"""

from __future__ import annotations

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
from ...normalization import names as norm

RULE_CODE: str = "BR-EK1-002"
VALIDATOR_KEY: str = "ek1.student_name.v1"


def evaluate(observation: FieldObservation) -> RuleCandidate:
    """Evaluate the student-name observation into a K candidate.

    MISSING is a decided FAIL. UNREADABLE / CONFLICT go to NEEDS_REVIEW. A
    PRESENT value is checked against the full M2 name rule.
    """
    evidence = collect_evidence_ids(observation)

    if observation.state is ObservationState.MISSING:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.STUDENT_NAME_MISSING, evidence)
    if observation.state is ObservationState.UNREADABLE:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_CONFLICT, evidence)

    value = observation.normalized_value or ""
    if not norm.is_valid_full_name(value):
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.STUDENT_NAME_FORMAT, evidence)

    return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
