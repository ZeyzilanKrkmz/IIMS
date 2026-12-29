"""Typed rule-engine contract shared by the K validators.

Scope boundary (docs/07 section 4): a pure validator consumes trusted field
observations plus an immutable pinned context and produces an evaluation
*candidate*. Publishing a final result additionally requires same-run /
same-revision evidence verification, which is an integration-layer concern and
is intentionally NOT performed here. ``evidence_ref_ids`` is a typed placeholder
for that later binding.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum

from . import reasons

MODE_K: str = "K"


class ObservationState(StrEnum):
    """State of an extracted field observation (docs/07 section 4.2)."""

    PRESENT = "PRESENT"  # value observed; may still be invalid
    MISSING = "MISSING"  # ROI genuinely empty or an S1 blank marker
    UNREADABLE = "UNREADABLE"  # value could not be read reliably
    CONFLICT = "CONFLICT"  # two reliable candidates disagree


class Disposition(StrEnum):
    """Operational disposition of a rule result (docs/07 section 4.3)."""

    DECIDED = "DECIDED"
    NEEDS_REVIEW = "NEEDS_REVIEW"
    ERROR = "ERROR"
    NOT_APPLICABLE = "NOT_APPLICABLE"
    NOT_EVALUATED = "NOT_EVALUATED"


class Decision(StrEnum):
    """Binary S1 decision. Present only when disposition is DECIDED."""

    PASS = "PASS"
    FAIL = "FAIL"


@dataclass(frozen=True)
class EvidenceRef:
    """Typed placeholder for an evidence reference.

    Carries only an opaque locator and metadata, never raw PII or image data.
    Same-run / same-revision verification happens in the integration layer.
    """

    field_key: str
    evidence_kind: str = "FIELD_OBSERVATION"
    locator: str | None = None


@dataclass(frozen=True)
class FieldObservation:
    """A single trusted, already-extracted field observation.

    ``normalized_value`` carries the extraction layer's lossless normalized
    representation and is expected to be non-empty only when ``state`` is
    PRESENT. The validator must not turn a PRESENT-but-invalid value into
    MISSING, nor vice versa.
    """

    field_key: str
    state: ObservationState
    normalized_value: str | None = None
    evidence: EvidenceRef | None = None


@dataclass(frozen=True)
class PinnedContext:
    """Immutable evaluation context. Never read the clock inside a validator.

    ``evaluation_year`` is supplied explicitly as an input (docs/07: do not take
    the evaluation year from the system clock). Other pinned fields are added by
    later slices as the rules that need them are implemented.
    """

    evaluation_year: int


@dataclass(frozen=True)
class RuleCandidate:
    """Evaluation candidate produced by a pure validator.

    Invariant INV-11 (docs/02): a binary ``decision`` exists if and only if the
    disposition is DECIDED. This is enforced here so a malformed result cannot
    be constructed.
    """

    rule_code: str
    validator_key: str
    mode: str
    disposition: Disposition
    decision: Decision | None
    reason_code: str
    reason_version: str = reasons.REASON_CATALOG_VERSION
    safe_explanation: str | None = None
    evidence_ref_ids: Sequence[str] = field(default_factory=tuple)

    def __post_init__(self) -> None:
        is_decided = self.disposition is Disposition.DECIDED
        if is_decided and self.decision is None:
            raise ValueError("DECIDED disposition requires a binary decision")
        if not is_decided and self.decision is not None:
            raise ValueError(f"{self.disposition.value} disposition must have a null decision")


def _candidate(
    rule_code: str,
    validator_key: str,
    disposition: Disposition,
    decision: Decision | None,
    reason_code: str,
    evidence_ref_ids: Sequence[str],
) -> RuleCandidate:
    return RuleCandidate(
        rule_code=rule_code,
        validator_key=validator_key,
        mode=MODE_K,
        disposition=disposition,
        decision=decision,
        reason_code=reason_code,
        reason_version=reasons.REASON_CATALOG_VERSION,
        safe_explanation=reasons.safe_text(reason_code),
        evidence_ref_ids=tuple(evidence_ref_ids),
    )


def k_pass(
    rule_code: str,
    validator_key: str,
    evidence_ref_ids: Sequence[str] = (),
) -> RuleCandidate:
    """Build a DECIDED/PASS K candidate."""
    return _candidate(
        rule_code,
        validator_key,
        Disposition.DECIDED,
        Decision.PASS,
        reasons.RULE_SATISFIED,
        evidence_ref_ids,
    )


def k_fail(
    rule_code: str,
    validator_key: str,
    reason_code: str,
    evidence_ref_ids: Sequence[str] = (),
) -> RuleCandidate:
    """Build a DECIDED/FAIL K candidate with an evidence-backed reason."""
    return _candidate(
        rule_code,
        validator_key,
        Disposition.DECIDED,
        Decision.FAIL,
        reason_code,
        evidence_ref_ids,
    )


def k_review(
    rule_code: str,
    validator_key: str,
    reason_code: str,
    evidence_ref_ids: Sequence[str] = (),
) -> RuleCandidate:
    """Build a NEEDS_REVIEW K candidate (null decision)."""
    return _candidate(
        rule_code,
        validator_key,
        Disposition.NEEDS_REVIEW,
        None,
        reason_code,
        evidence_ref_ids,
    )


def collect_evidence_ids(*observations: FieldObservation | None) -> tuple[str, ...]:
    """Gather non-null evidence locators from the contributing observations.

    These are placeholders; the integration layer is responsible for verifying
    that each reference belongs to the same audit run and revision.
    """
    ids: list[str] = []
    for obs in observations:
        if obs is not None and obs.evidence is not None and obs.evidence.locator:
            ids.append(obs.evidence.locator)
    return tuple(ids)
