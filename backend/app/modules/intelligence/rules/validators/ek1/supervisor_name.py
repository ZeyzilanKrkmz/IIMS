"""BR-EK1-015 (M15) - supervisor name validator. Pure function, mode K.

S1 (docs/07 section 6.2): the M2 name rule plus titles. Leading allowlisted
titles are stripped and the remaining name part must have at least two tokens; a
dotted single-letter abbreviation (``H.``) is accepted. Only the S1-confirmed
titles are recognised; an unknown dotted title or an apostrophe/hyphen name is
ambiguous and routed to NEEDS_REVIEW (Q-06), never auto-failed. Clear violations
(a digit, a title with no name, a single name) are a decided FAIL.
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

RULE_CODE: str = "BR-EK1-015"
VALIDATOR_KEY: str = "ek1.supervisor_name.v1"


def evaluate(observation: FieldObservation) -> RuleCandidate:
    """Evaluate the supervisor-name observation into one K candidate."""
    evidence = collect_evidence_ids(observation)

    if observation.state is ObservationState.MISSING:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.SUPERVISOR_NAME_MISSING, evidence)
    if observation.state is ObservationState.UNREADABLE:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_CONFLICT, evidence)

    verdict = norm.classify_supervisor_name(observation.normalized_value or "")
    if verdict == "VALID":
        return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
    if verdict == "REVIEW":
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.POLICY_UNCONFIRMED, evidence)
    return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.SUPERVISOR_NAME_FORMAT, evidence)
