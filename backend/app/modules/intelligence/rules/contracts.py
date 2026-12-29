"""Typed rule-engine contract shared by the K validators.

Scope boundary (docs/07 section 4): a pure validator consumes trusted field
observations plus an immutable pinned context and produces an evaluation
*candidate*. Publishing a final result additionally requires same-run /
same-revision evidence verification, which is an integration-layer concern and
is intentionally NOT performed here. ``evidence_ref_ids`` is a typed placeholder
for that later binding.
"""

from __future__ import annotations

import datetime
from collections.abc import Sequence
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Protocol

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


class StampContactState(StrEnum):
    """Stamp-exception evidence state for a blank contact field (docs/07 8.1).

    A stamp can rescue a genuinely blank field ONLY when the correct-section
    stamp carries a legible instance of the relevant contact. A stamp never
    rescues a PRESENT-but-invalid written value.
    """

    LEGIBLE = "LEGIBLE"  # correct-section stamp carries the relevant legible contact
    ABSENCE_ESTABLISHED = "ABSENCE_ESTABLISHED"  # confirmed no rescuing stamp/contact
    INDETERMINATE = "INDETERMINATE"  # stamp could not establish presence or absence


@dataclass(frozen=True)
class StampContactEvidence:
    """Typed stamp-exception input for the blank-field branch (docs/07 8.1).

    This keeps the validator a pure function: the (visual / H-layer) judgement of
    whether a stamp establishes a legible contact is supplied as a typed state,
    never computed from an image inside a K validator.
    """

    state: StampContactState
    evidence: EvidenceRef | None = None


# A field or stamp observation that can contribute an evidence locator. The
# member is a read-only property so frozen-dataclass attributes satisfy it.
class _HasEvidence(Protocol):
    @property
    def evidence(self) -> EvidenceRef | None: ...


@dataclass(frozen=True)
class PinnedContext:
    """Immutable evaluation context. Never read the clock inside a validator.

    ``evaluation_year`` is supplied explicitly as an input (docs/07: do not take
    the evaluation year from the system clock). Other pinned fields are added by
    later slices as the rules that need them are implemented.

    ``uploaded_date`` is the revision upload date in the pinned business timezone
    (docs/07 section 8.2): an immutable event date, never the server clock. It is
    used by M21; rules that do not need it leave it None.
    """

    evaluation_year: int
    uploaded_date: datetime.date | None = None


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
    reason_code: str = reasons.RULE_SATISFIED,
) -> RuleCandidate:
    """Build a DECIDED/PASS K candidate.

    ``reason_code`` defaults to RULE_SATISFIED but may name a specific PASS
    reason (for example a stamp-exception code) so the reviewer can see which
    S1 path produced the pass.
    """
    return _candidate(
        rule_code,
        validator_key,
        Disposition.DECIDED,
        Decision.PASS,
        reason_code,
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


def k_not_evaluated(
    rule_code: str,
    validator_key: str,
    mode: str,
    reason_code: str = reasons.NOT_RUN_GATE,
    evidence_ref_ids: Sequence[str] = (),
) -> RuleCandidate:
    """Build a NOT_EVALUATED candidate (null decision) for any mode.

    Used for rules that were not run - for example the V/H rules whose visual
    engine is not yet available - so the ledger still carries an explicit,
    typed row per expected rule instead of a silent gap.
    """
    return RuleCandidate(
        rule_code=rule_code,
        validator_key=validator_key,
        mode=mode,
        disposition=Disposition.NOT_EVALUATED,
        decision=None,
        reason_code=reason_code,
        reason_version=reasons.REASON_CATALOG_VERSION,
        safe_explanation=reasons.safe_text(reason_code),
        evidence_ref_ids=tuple(evidence_ref_ids),
    )


def collect_evidence_ids(*observations: _HasEvidence | None) -> tuple[str, ...]:
    """Gather non-null evidence locators from the contributing observations.

    Accepts anything carrying an ``evidence`` reference (field observations and
    stamp evidence). These are placeholders; the integration layer is
    responsible for verifying that each reference belongs to the same audit run
    and revision.
    """
    ids: list[str] = []
    for obs in observations:
        if obs is not None and obs.evidence is not None and obs.evidence.locator:
            ids.append(obs.evidence.locator)
    return tuple(ids)
