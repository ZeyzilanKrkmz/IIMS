"""Shared helpers for the stamp-exception contact rules M7 / M8 / M17 / M18.

docs/07 section 8.1 (contact resolution): when a contact field is genuinely
blank, the correct-section stamp may rescue it. If the stamp carries a legible
relevant contact the rule PASSes under the stamp exception; if the absence of a
rescuing stamp is established the rule FAILs; otherwise the result is
NEEDS_REVIEW. A stamp never rescues a PRESENT-but-invalid written value, so this
branch is only ever reached for a MISSING field.
"""

from __future__ import annotations

from collections.abc import Sequence

from ... import reasons
from ...contracts import (
    RuleCandidate,
    StampContactEvidence,
    StampContactState,
    k_fail,
    k_pass,
    k_review,
)


def resolve_blank_with_stamp(
    rule_code: str,
    validator_key: str,
    stamp: StampContactEvidence | None,
    missing_reason: str,
    stamp_pass_reason: str,
    evidence_ref_ids: Sequence[str],
) -> RuleCandidate:
    """Resolve a blank contact field against the stamp exception (docs/07 8.1).

    With no stamp input at all the absence is treated as not established, so the
    conservative result is NEEDS_REVIEW rather than a FAIL on missing evidence.
    """
    if stamp is None or stamp.state is StampContactState.INDETERMINATE:
        return k_review(rule_code, validator_key, reasons.FIELD_UNREADABLE, evidence_ref_ids)
    if stamp.state is StampContactState.LEGIBLE:
        return k_pass(rule_code, validator_key, evidence_ref_ids, reason_code=stamp_pass_reason)
    # ABSENCE_ESTABLISHED
    return k_fail(rule_code, validator_key, missing_reason, evidence_ref_ids)
