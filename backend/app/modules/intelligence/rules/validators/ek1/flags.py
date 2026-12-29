"""E/H flag validators M11 / M13 / M14. Pure functions, mode K.

Each field must carry an exact E / H / Evet / Hayır value. A valid flag passes
regardless of YES or NO; the YES/NO meaning matters only to downstream rules
(for example M13 Saturday feeds M26). Empty is a decided FAIL.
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
from ...normalization import flags as norm


def _evaluate_flag(
    observation: FieldObservation,
    rule_code: str,
    validator_key: str,
    missing_reason: str,
    invalid_reason: str,
) -> RuleCandidate:
    evidence = collect_evidence_ids(observation)

    if observation.state is ObservationState.MISSING:
        return k_fail(rule_code, validator_key, missing_reason, evidence)
    if observation.state is ObservationState.UNREADABLE:
        return k_review(rule_code, validator_key, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(rule_code, validator_key, reasons.FIELD_CONFLICT, evidence)

    if norm.parse_eh(observation.normalized_value or "") is None:
        return k_fail(rule_code, validator_key, invalid_reason, evidence)
    return k_pass(rule_code, validator_key, evidence)


def evaluate_foreign(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-011 - foreign-internship E/H flag."""
    return _evaluate_flag(
        observation,
        "BR-EK1-011",
        "ek1.foreign.v1",
        reasons.FOREIGN_FLAG_MISSING,
        reasons.FOREIGN_FLAG_INVALID,
    )


def evaluate_saturday(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-013 - Saturday-working E/H flag."""
    return _evaluate_flag(
        observation,
        "BR-EK1-013",
        "ek1.saturday.v1",
        reasons.SATURDAY_FLAG_MISSING,
        reasons.SATURDAY_FLAG_INVALID,
    )


def evaluate_paid(observation: FieldObservation) -> RuleCandidate:
    """BR-EK1-014 - paid-internship E/H flag."""
    return _evaluate_flag(
        observation,
        "BR-EK1-014",
        "ek1.paid.v1",
        reasons.PAID_FLAG_MISSING,
        reasons.PAID_FLAG_INVALID,
    )
