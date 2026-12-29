"""BR-EK1-003 (M3) - identity number validator. Pure function, mode K.

S1: 11 digits, non-zero first digit, both check digits consistent (docs/07
section 6.1). A 99 prefix requires a separate nationality field. This checks the
document value only; it does not verify a real person or citizenship.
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
from ...normalization import identity as norm

RULE_CODE: str = "BR-EK1-003"
VALIDATOR_KEY: str = "ek1.identity.v1"


def _review_reason(state: ObservationState) -> str:
    return (
        reasons.FIELD_CONFLICT if state is ObservationState.CONFLICT else reasons.FIELD_UNREADABLE
    )


def evaluate(
    observation: FieldObservation,
    nationality: FieldObservation | None = None,
) -> RuleCandidate:
    """Evaluate the identity observation (and nationality for 99-prefix) into K.

    ``nationality`` is the separate uyruk field; it is only consulted when the
    core uses the 99 foreigner prefix.
    """
    evidence = collect_evidence_ids(observation, nationality)

    if observation.state is ObservationState.MISSING:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.ID_MISSING, evidence)
    if observation.state in (ObservationState.UNREADABLE, ObservationState.CONFLICT):
        return k_review(RULE_CODE, VALIDATOR_KEY, _review_reason(observation.state), evidence)

    core = norm.parse_core(observation.normalized_value or "")
    if core is None or not norm.is_well_formed(core):
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.ID_FORMAT, evidence)
    if not norm.checksum_valid(core):
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.ID_CHECKSUM, evidence)

    if norm.starts_with_foreigner_prefix(core):
        if nationality is None or nationality.state is ObservationState.MISSING:
            return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.NATIONALITY_REQUIRED, evidence)
        if nationality.state in (
            ObservationState.UNREADABLE,
            ObservationState.CONFLICT,
        ):
            return k_review(RULE_CODE, VALIDATOR_KEY, _review_reason(nationality.state), evidence)

    return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
