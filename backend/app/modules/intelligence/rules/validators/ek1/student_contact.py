"""BR-EK1-004 (M4) - student e-mail AND mobile phone validator. Pure, mode K.

S1: the student e-mail and mobile phone are both required and both must be
valid. There is no stamp / institution-phone exception for the student.

Composition follows the AND semantics in docs/07 section 4.3: an independent,
evidence-backed FALSE yields FAIL even if the other operand is UNKNOWN; all TRUE
yields PASS; otherwise (an UNKNOWN with no proven FALSE) the result is
NEEDS_REVIEW. The primary reason uses a deterministic priority: e-mail before
mobile, MISSING before FORMAT.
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
from ...normalization import contact as norm

RULE_CODE: str = "BR-EK1-004"
VALIDATOR_KEY: str = "ek1.student_contact.v1"

# A per-field outcome: (truth, reason_code). truth is True / False / None(UNKNOWN).
_FieldOutcome = tuple[bool | None, str]


def _review_reason(state: ObservationState) -> str:
    return (
        reasons.FIELD_CONFLICT if state is ObservationState.CONFLICT else reasons.FIELD_UNREADABLE
    )


def _evaluate_email(observation: FieldObservation) -> _FieldOutcome:
    if observation.state is ObservationState.MISSING:
        return (False, reasons.STUDENT_EMAIL_MISSING)
    if observation.state in (ObservationState.UNREADABLE, ObservationState.CONFLICT):
        return (None, _review_reason(observation.state))
    value = observation.normalized_value or ""
    if norm.normalize_email(value) is not None:
        return (True, reasons.RULE_SATISFIED)
    return (False, reasons.STUDENT_EMAIL_FORMAT)


def _evaluate_mobile(observation: FieldObservation) -> _FieldOutcome:
    if observation.state is ObservationState.MISSING:
        return (False, reasons.STUDENT_MOBILE_MISSING)
    if observation.state in (ObservationState.UNREADABLE, ObservationState.CONFLICT):
        return (None, _review_reason(observation.state))
    value = observation.normalized_value or ""
    if norm.normalize_mobile(value) is not None:
        return (True, reasons.RULE_SATISFIED)
    return (False, reasons.STUDENT_MOBILE_FORMAT)


def evaluate(
    email_observation: FieldObservation,
    mobile_observation: FieldObservation,
    context: PinnedContext | None = None,
) -> RuleCandidate:
    """Evaluate the paired e-mail / mobile observations into one K candidate.

    ``context`` is accepted for a uniform validator signature but is not used by
    M4. Both fields are required; see the module docstring for the composition.
    """
    evidence = collect_evidence_ids(email_observation, mobile_observation)

    email_truth, email_reason = _evaluate_email(email_observation)
    mobile_truth, mobile_reason = _evaluate_mobile(mobile_observation)

    # Proven FALSE wins regardless of the other operand (AND semantics),
    # with e-mail taking deterministic priority over mobile.
    if email_truth is False:
        return k_fail(RULE_CODE, VALIDATOR_KEY, email_reason, evidence)
    if mobile_truth is False:
        return k_fail(RULE_CODE, VALIDATOR_KEY, mobile_reason, evidence)

    if email_truth is True and mobile_truth is True:
        return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)

    # No proven FALSE, at least one UNKNOWN -> review (e-mail reason first).
    review_reason = email_reason if email_truth is None else mobile_reason
    return k_review(RULE_CODE, VALIDATOR_KEY, review_reason, evidence)
