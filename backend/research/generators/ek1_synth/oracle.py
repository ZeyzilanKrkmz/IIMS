"""Independent synthetic oracle for the generator (docs/08 sections 4 and 6.2).

Expected labels are composed from the scenario's hand-authored deltas over an
all-PASS baseline. This module NEVER imports or calls a production validator: the
ground truth must be independent of the code under test, or the evaluation would
be circular (docs/08 section 4). Provenance is SYNTHETIC_ORACLE throughout.

The outcome mapping is deliberate:
- PASS / FAIL -> INCLUDED with a binary reference decision (a scored pair).
- AMBIGUOUS  -> UNKNOWN eligibility, no binary decision; the oracle refuses to
  invent a binary truth for a genuine S1 ambiguity (docs/08 section 6.2).
"""

from __future__ import annotations

from app.modules.intelligence.evaluation.join import (
    ConsensusProvenance,
    Eligibility,
    ReferenceLabel,
)
from app.modules.intelligence.rules.contracts import Decision
from app.modules.intelligence.rules.manifest import MODE_K, specs_for_mode

from .model import ExpectedOutcome, Variant

RULE_VERSION: str = "1"
AMBIGUOUS_REASON: str = "AMBIGUOUS_NO_BINARY_TRUTH"

K_CODES: tuple[str, ...] = tuple(spec.rule_code for spec in specs_for_mode(MODE_K))


def _label(sample_id: str, rule_code: str, outcome: ExpectedOutcome) -> ReferenceLabel:
    if outcome is ExpectedOutcome.AMBIGUOUS:
        return ReferenceLabel(
            sample_id=sample_id,
            rule_code=rule_code,
            rule_version=RULE_VERSION,
            eligibility=Eligibility.UNKNOWN,
            reference_decision=None,
            exclusion_reason_code=AMBIGUOUS_REASON,
            consensus_provenance=ConsensusProvenance.SYNTHETIC_ORACLE,
        )
    decision = Decision.FAIL if outcome is ExpectedOutcome.FAIL else Decision.PASS
    return ReferenceLabel(
        sample_id=sample_id,
        rule_code=rule_code,
        rule_version=RULE_VERSION,
        eligibility=Eligibility.INCLUDED,
        reference_decision=decision,
        consensus_provenance=ConsensusProvenance.SYNTHETIC_ORACLE,
    )


def labels_for_variant(sample_id: str, variant: Variant) -> tuple[ReferenceLabel, ...]:
    """Compose the full 18-rule K label set for one variant document.

    Every K rule not named in ``label_deltas`` is expected PASS; a named rule
    takes its declared outcome. The result covers exactly the 18 K rules in
    canonical manifest order.
    """
    return tuple(
        _label(sample_id, code, variant.label_deltas.get(code, ExpectedOutcome.PASS))
        for code in K_CODES
    )
