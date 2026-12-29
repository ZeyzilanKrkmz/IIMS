"""Company e-mail (M8) and supervisor e-mail (M17) validators. Pure, mode K.

Both follow the same shape: a PRESENT value is checked with the S1 e-mail shape
(docs/07 section 6, reused from M4); a genuinely blank field may be rescued by
the correct-section e-mail stamp (docs/07 section 8.1). A stamp never rescues a
PRESENT-but-invalid value. UNREADABLE / CONFLICT go to NEEDS_REVIEW.
"""

from __future__ import annotations

from ... import reasons
from ...contracts import (
    FieldObservation,
    ObservationState,
    RuleCandidate,
    StampContactEvidence,
    collect_evidence_ids,
    k_fail,
    k_pass,
    k_review,
)
from ...normalization import contact as norm
from ._common import resolve_blank_with_stamp

RULE_CODE_ORG: str = "BR-EK1-008"
VALIDATOR_KEY_ORG: str = "ek1.org_email.v1"
RULE_CODE_SUPERVISOR: str = "BR-EK1-017"
VALIDATOR_KEY_SUPERVISOR: str = "ek1.supervisor_email.v1"


def _evaluate_email(
    observation: FieldObservation,
    stamp: StampContactEvidence | None,
    rule_code: str,
    validator_key: str,
    missing_reason: str,
    format_reason: str,
    stamp_pass_reason: str,
) -> RuleCandidate:
    evidence = collect_evidence_ids(observation, stamp)

    if observation.state is ObservationState.MISSING:
        return resolve_blank_with_stamp(
            rule_code, validator_key, stamp, missing_reason, stamp_pass_reason, evidence
        )
    if observation.state is ObservationState.UNREADABLE:
        return k_review(rule_code, validator_key, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(rule_code, validator_key, reasons.FIELD_CONFLICT, evidence)

    value = observation.normalized_value or ""
    if norm.normalize_email(value) is None:
        return k_fail(rule_code, validator_key, format_reason, evidence)
    return k_pass(rule_code, validator_key, evidence)


def evaluate_org_email(
    observation: FieldObservation,
    stamp: StampContactEvidence | None = None,
) -> RuleCandidate:
    """BR-EK1-008 (M8) - company e-mail with stamp exception."""
    return _evaluate_email(
        observation,
        stamp,
        RULE_CODE_ORG,
        VALIDATOR_KEY_ORG,
        reasons.ORG_EMAIL_MISSING,
        reasons.ORG_EMAIL_FORMAT,
        reasons.ORG_EMAIL_STAMP_EXCEPTION,
    )


def evaluate_supervisor_email(
    observation: FieldObservation,
    stamp: StampContactEvidence | None = None,
) -> RuleCandidate:
    """BR-EK1-017 (M17) - supervisor e-mail with stamp exception."""
    return _evaluate_email(
        observation,
        stamp,
        RULE_CODE_SUPERVISOR,
        VALIDATOR_KEY_SUPERVISOR,
        reasons.SUPERVISOR_EMAIL_MISSING,
        reasons.SUPERVISOR_EMAIL_FORMAT,
        reasons.SUPERVISOR_EMAIL_STAMP_EXCEPTION,
    )
