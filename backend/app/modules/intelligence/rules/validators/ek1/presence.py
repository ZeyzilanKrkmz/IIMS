"""Non-empty text field validators M5 / M6 / M16. Pure functions, mode K.

S1: the field must be non-empty; content is not checked (hand / computer / stamp
all allowed). A PRESENT value therefore passes without inspecting its content; a
genuinely empty field is a decided FAIL.

Note: S1 allows a stamp to carry some of these values when the field itself is
blank (for example the company-name stamp for M5). That stamp exception needs
stamp evidence and is an integration-layer concern (same family as M7/M8/M17);
in this pure-K slice a blank field is a plain FAIL.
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


def _evaluate_non_empty(
    observation: FieldObservation,
    rule_code: str,
    validator_key: str,
    missing_reason: str,
) -> RuleCandidate:
    evidence = collect_evidence_ids(observation)

    if observation.state is ObservationState.MISSING:
        return k_fail(rule_code, validator_key, missing_reason, evidence)
    if observation.state is ObservationState.UNREADABLE:
        return k_review(rule_code, validator_key, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(rule_code, validator_key, reasons.FIELD_CONFLICT, evidence)
    return k_pass(rule_code, validator_key, evidence)


def evaluate_org_name(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-005 - company name non-empty."""
    return _evaluate_non_empty(
        observation, "BR-EK1-005", "ek1.org_name.v1", reasons.ORG_NAME_MISSING
    )


def evaluate_org_field(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-006 - company activity field non-empty."""
    return _evaluate_non_empty(
        observation, "BR-EK1-006", "ek1.org_field.v1", reasons.ORG_FIELD_MISSING
    )


def evaluate_supervisor_title(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-016 - supervisor duty title non-empty."""
    return _evaluate_non_empty(
        observation,
        "BR-EK1-016",
        "ek1.supervisor_title.v1",
        reasons.SUPERVISOR_TITLE_MISSING,
    )
