"""BR-EK1-007 (M7) - company phone validator. Pure function, mode K.

S1: at least one written company phone must be a valid generic phone. The field
can hold several candidate numbers, so the composition is an OR (docs/07 section
4.3 / 8.1): one proven-valid candidate PASSes; if every candidate is proven
invalid the rule FAILs; if a candidate is ambiguous and none is valid the result
is NEEDS_REVIEW. A genuinely blank field may be rescued by the company-phone
stamp (docs/07 section 8.1). A stamp never rescues an invalid written number.
"""

from __future__ import annotations

from collections.abc import Sequence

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

RULE_CODE: str = "BR-EK1-007"
VALIDATOR_KEY: str = "ek1.org_phone.v1"

_AMBIGUOUS_STATES = (ObservationState.UNREADABLE, ObservationState.CONFLICT)


def evaluate_org_phone(
    phone_observations: Sequence[FieldObservation],
    stamp: StampContactEvidence | None = None,
) -> RuleCandidate:
    """Evaluate the company-phone candidate array into one K candidate.

    ``phone_observations`` is the array of observed candidate numbers (each a
    PRESENT value, or UNREADABLE / CONFLICT when a candidate is ambiguous).
    An empty array, or one with only MISSING entries, is treated as a blank
    field and routed through the stamp exception.
    """
    evidence = collect_evidence_ids(*phone_observations, stamp)

    present = [obs for obs in phone_observations if obs.state is ObservationState.PRESENT]
    ambiguous = [obs for obs in phone_observations if obs.state in _AMBIGUOUS_STATES]

    if not present and not ambiguous:
        return resolve_blank_with_stamp(
            RULE_CODE,
            VALIDATOR_KEY,
            stamp,
            reasons.ORG_PHONE_MISSING,
            reasons.ORG_PHONE_STAMP_EXCEPTION,
            evidence,
        )

    if any(norm.normalize_generic_phone(obs.normalized_value or "") is not None for obs in present):
        return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)

    if ambiguous:
        has_conflict = any(obs.state is ObservationState.CONFLICT for obs in ambiguous)
        review_reason = reasons.FIELD_CONFLICT if has_conflict else reasons.FIELD_UNREADABLE
        return k_review(RULE_CODE, VALIDATOR_KEY, review_reason, evidence)

    return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.ORG_PHONE_FORMAT, evidence)
