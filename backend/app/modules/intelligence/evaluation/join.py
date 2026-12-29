"""Join expected targets with reference labels and predictions (docs/08 section 8).

The join is a LEFT JOIN over every planned target: each target is accounted for
exactly once (scored, availability failure, excluded, unknown, or version
mismatch). A model prediction NEVER sees the reference label; this module only
joins already-finalized predictions with an independently frozen label set.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from enum import StrEnum

from ..rules.contracts import Decision, Disposition, RuleCandidate
from .metrics import ConfusionCounts, EvaluationTally


class Eligibility(StrEnum):
    INCLUDED = "INCLUDED"
    EXCLUDED = "EXCLUDED"
    UNKNOWN = "UNKNOWN"


class ConsensusProvenance(StrEnum):
    """Where a reference label came from (docs/08 sections 6.2 and 7).

    A synthetic ground-truth label and a shared commission label are different
    label sets and are never silently merged. UNKNOWN marks a label whose
    provenance is not established.
    """

    SYNTHETIC_ORACLE = "SYNTHETIC_ORACLE"
    SYNTHETIC_GROUND_TRUTH = "SYNTHETIC_GROUND_TRUTH"
    CONSENSUS_ONLY = "CONSENSUS_ONLY"
    UNKNOWN = "UNKNOWN"


@dataclass(frozen=True)
class ExpectedTarget:
    """One planned reference-side (sample, rule, rule_version) target."""

    sample_id: str
    rule_code: str
    rule_version: str


@dataclass(frozen=True)
class ReferenceLabel:
    """A frozen reference label (docs/08 section 6.2)."""

    sample_id: str
    rule_code: str
    rule_version: str
    eligibility: Eligibility
    reference_decision: Decision | None = None
    exclusion_reason_code: str | None = None
    consensus_provenance: ConsensusProvenance | None = None


@dataclass(frozen=True)
class PredictionRow:
    """A finalized prediction for one (sample, rule) target."""

    sample_id: str
    rule_code: str
    rule_version: str
    disposition: Disposition
    decision: Decision | None


_Key = tuple[str, str]


def _key(sample_id: str, rule_code: str) -> _Key:
    return (sample_id, rule_code)


class _Accumulator:
    """Mutable running counts while joining; converted to a frozen tally."""

    def __init__(self) -> None:
        self.tp = self.tn = self.fp = self.fn = 0
        self.review = self.error = self.not_evaluated = 0
        self.missing = self.unexpected_na = self.version_mismatch = 0
        self.excluded = self.unknown = 0
        self.n_eligible = 0
        self.eligible_fail_nondecided = 0

    def score(self, reference_fail: bool, predicted: Decision) -> None:
        if reference_fail:
            if predicted is Decision.FAIL:
                self.tp += 1
            else:
                self.fn += 1
        elif predicted is Decision.FAIL:
            self.fp += 1
        else:
            self.tn += 1

    def nondecided(self, disposition: Disposition) -> None:
        if disposition is Disposition.NEEDS_REVIEW:
            self.review += 1
        elif disposition is Disposition.ERROR:
            self.error += 1
        elif disposition is Disposition.NOT_EVALUATED:
            self.not_evaluated += 1
        elif disposition is Disposition.NOT_APPLICABLE:
            self.unexpected_na += 1
        else:  # pragma: no cover - defensive; DECIDED handled before this call
            self.missing += 1


def join_and_tally(
    expected_targets: Sequence[ExpectedTarget],
    reference_labels: Mapping[_Key, ReferenceLabel],
    predictions: Mapping[_Key, PredictionRow],
) -> EvaluationTally:
    """Account for every expected target exactly once and return the tally."""
    acc = _Accumulator()

    for target in expected_targets:
        key = _key(target.sample_id, target.rule_code)
        label = reference_labels.get(key)

        if label is None or label.eligibility is Eligibility.UNKNOWN:
            acc.unknown += 1
            continue
        if label.eligibility is Eligibility.EXCLUDED:
            acc.excluded += 1
            continue
        # INCLUDED requires a binary reference decision; otherwise it is a label gap.
        if label.reference_decision is None:
            acc.unknown += 1
            continue

        acc.n_eligible += 1
        reference_fail = label.reference_decision is Decision.FAIL
        prediction = predictions.get(key)

        if prediction is None:
            acc.missing += 1
            if reference_fail:
                acc.eligible_fail_nondecided += 1
            continue
        if prediction.rule_version != target.rule_version:
            acc.version_mismatch += 1
            if reference_fail:
                acc.eligible_fail_nondecided += 1
            continue
        if prediction.disposition is Disposition.DECIDED and prediction.decision is not None:
            acc.score(reference_fail, prediction.decision)
            continue

        acc.nondecided(prediction.disposition)
        if reference_fail:
            acc.eligible_fail_nondecided += 1

    return EvaluationTally(
        n_expected=len(expected_targets),
        n_eligible=acc.n_eligible,
        confusion=ConfusionCounts(tp=acc.tp, tn=acc.tn, fp=acc.fp, fn=acc.fn),
        review=acc.review,
        error=acc.error,
        not_evaluated=acc.not_evaluated,
        missing=acc.missing,
        unexpected_na=acc.unexpected_na,
        version_mismatch=acc.version_mismatch,
        excluded=acc.excluded,
        unknown=acc.unknown,
        eligible_fail_nondecided=acc.eligible_fail_nondecided,
    )


def predictions_from_ledger(
    sample_id: str,
    ledger: Iterable[RuleCandidate],
    rule_version: str = "1",
) -> dict[_Key, PredictionRow]:
    """Adapt an audit ledger into prediction rows keyed by (sample_id, rule_code).

    ``rule_version`` is supplied by the caller because a RuleCandidate carries a
    reason-catalogue version, not a rule-pack version.
    """
    rows: dict[_Key, PredictionRow] = {}
    for candidate in ledger:
        rows[_key(sample_id, candidate.rule_code)] = PredictionRow(
            sample_id=sample_id,
            rule_code=candidate.rule_code,
            rule_version=rule_version,
            disposition=candidate.disposition,
            decision=candidate.decision,
        )
    return rows
