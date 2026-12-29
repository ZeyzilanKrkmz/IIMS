"""BR-EK1-018 (M18) - supervisor phone validator. Pure function, mode K.

S1 (docs/07 section 7 / 8.1): the supervisor phone PASSes when it is a valid
generic phone on its own, OR when it is an internal extension AND a company phone
is written somewhere on the form. A genuinely blank field may be rescued by the
authorised-section stamp. The firm-phone-written check does not require M7 to
PASS; it only needs the company-phone field to carry a written value.

Extension format is undefined in S1 (Q-06); see ``normalization.contact
.looks_like_extension`` for the deliberately narrow candidate rule.
"""

from __future__ import annotations

from enum import Enum, auto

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

RULE_CODE: str = "BR-EK1-018"
VALIDATOR_KEY: str = "ek1.supervisor_phone.v1"


class _OrgPhonePresence(Enum):
    WRITTEN = auto()
    ABSENT = auto()
    AMBIGUOUS = auto()


def _org_phone_presence(observation: FieldObservation | None) -> _OrgPhonePresence:
    """Map the company-phone field state to a written-presence signal.

    No observation (``None``) or a MISSING field means no written firm phone.
    """
    if observation is None or observation.state is ObservationState.MISSING:
        return _OrgPhonePresence.ABSENT
    if observation.state is ObservationState.PRESENT:
        return _OrgPhonePresence.WRITTEN
    return _OrgPhonePresence.AMBIGUOUS


def evaluate_supervisor_phone(
    observation: FieldObservation,
    org_phone_observation: FieldObservation | None = None,
    stamp: StampContactEvidence | None = None,
) -> RuleCandidate:
    """Evaluate the supervisor-phone observation into one K candidate."""
    evidence = collect_evidence_ids(observation, org_phone_observation, stamp)

    if observation.state is ObservationState.MISSING:
        return resolve_blank_with_stamp(
            RULE_CODE,
            VALIDATOR_KEY,
            stamp,
            reasons.SUPERVISOR_PHONE_MISSING,
            reasons.SUPERVISOR_PHONE_STAMP_EXCEPTION,
            evidence,
        )
    if observation.state is ObservationState.UNREADABLE:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_UNREADABLE, evidence)
    if observation.state is ObservationState.CONFLICT:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_CONFLICT, evidence)

    value = observation.normalized_value or ""

    # A valid standard phone passes independently of the company phone.
    if norm.normalize_generic_phone(value) is not None:
        return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)

    # An internal extension is acceptable only when a firm phone is written.
    if norm.looks_like_extension(value):
        presence = _org_phone_presence(org_phone_observation)
        if presence is _OrgPhonePresence.WRITTEN:
            return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
        if presence is _OrgPhonePresence.ABSENT:
            return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.EXTENSION_NO_ORG_PHONE, evidence)
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.FIELD_UNREADABLE, evidence)

    return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.SUPERVISOR_PHONE_FORMAT, evidence)
