"""Independent synthetic oracle for the MOCK fixtures (docs/08 sections 3-4).

Expected labels are authored by hand as literal data and are NEVER produced by
calling a production validator (docs/08: the oracle must not call the validator).
This covers the K rules only; the V/H oracle arrives with the visual-fixture
slice. Provenance is SYNTHETIC_ORACLE: this is synthetic ground truth, not a
commission decision.
"""

from __future__ import annotations

from ..rules.contracts import Decision
from ..rules.manifest import MODE_K, specs_for_mode
from .join import ConsensusProvenance, Eligibility, ReferenceLabel

_RULE_VERSION = "1"
_K_CODES: tuple[str, ...] = tuple(spec.rule_code for spec in specs_for_mode(MODE_K))

# Per-fixture set of K rule codes whose synthetic ground truth is FAIL. A fixture
# absent here is fully compliant (every K rule PASS).
_FIXTURE_FAILS: dict[str, frozenset[str]] = {
    "valid-ek1": frozenset(),
    "missing-student-no": frozenset({"BR-EK1-001"}),
}


def _label(sample_id: str, rule_code: str, decision: Decision) -> ReferenceLabel:
    return ReferenceLabel(
        sample_id=sample_id,
        rule_code=rule_code,
        rule_version=_RULE_VERSION,
        eligibility=Eligibility.INCLUDED,
        reference_decision=decision,
        consensus_provenance=ConsensusProvenance.SYNTHETIC_ORACLE,
    )


def oracle_labels(sample_id: str, fixture: str) -> tuple[ReferenceLabel, ...]:
    """Return the expected K-rule labels for a named MOCK fixture.

    Only fixtures listed in ``_FIXTURE_FAILS`` are authored; any other name
    yields an all-PASS set, so callers must pass a fixture whose ground truth is
    actually defined here.
    """
    fails = _FIXTURE_FAILS.get(fixture, frozenset())
    return tuple(
        _label(sample_id, code, Decision.FAIL if code in fails else Decision.PASS)
        for code in _K_CODES
    )
