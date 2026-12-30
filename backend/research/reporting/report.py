"""Evaluate the synthetic dataset and build per-rule + micro metrics.

Pure computation (docs/08 sections 8, 9): run the K audit on each document, join
the predictions with the generator's independent reference labels, and tally each
rule on its own and all rules pooled (micro). The AMBIGUOUS/EXCLUDED reason-code
breakdown is counted straight from the labels, so UNKNOWN coverage is reported by
reason rather than collapsed to a single number (ADR-0003).

This module only reads the evaluation and rules layers; it never mutates them and
never lets a prediction see a reference label.
"""

from __future__ import annotations

from collections import Counter
from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from app.modules.intelligence.evaluation.join import (
    Eligibility,
    ExpectedTarget,
    PredictionRow,
    ReferenceLabel,
    join_and_tally,
    predictions_from_ledger,
)
from app.modules.intelligence.evaluation.metrics import BinaryMetrics, EvaluationTally
from app.modules.intelligence.evaluation.reference import labels_by_key
from app.modules.intelligence.rules.audit.pipeline import run_k_audit
from app.modules.intelligence.rules.contracts import Decision
from app.modules.intelligence.rules.manifest import MODE_K

from ..generators.ek1_synth.dataset import DatasetItem
from ..generators.ek1_synth.oracle import K_CODES, RULE_VERSION
from ..generators.ek1_synth.split import Split

_Key = tuple[str, str]


@dataclass(frozen=True)
class RuleReport:
    """Confusion/coverage accounting and derived metrics for one rule."""

    rule_code: str
    mode: str
    tally: EvaluationTally
    metrics: BinaryMetrics


@dataclass(frozen=True)
class EvaluationReport:
    """The full evaluation of one synthetic dataset build."""

    seed: int
    item_count: int
    per_rule: tuple[RuleReport, ...]
    micro_tally: EvaluationTally
    micro_metrics: BinaryMetrics
    # exclusion_reason_code -> count over non-INCLUDED labels (UNKNOWN + EXCLUDED).
    exclusion_reason_counts: Mapping[str, int]


def _rule_report(
    rule_code: str,
    mode: str,
    reference_labels: Mapping[_Key, ReferenceLabel],
    predictions: Mapping[_Key, PredictionRow],
    targets: Sequence[ExpectedTarget],
) -> RuleReport:
    rule_targets = [target for target in targets if target.rule_code == rule_code]
    tally = join_and_tally(rule_targets, reference_labels, predictions)
    return RuleReport(
        rule_code=rule_code, mode=mode, tally=tally, metrics=BinaryMetrics.from_tally(tally)
    )


def _exclusion_reason_counts(labels: Sequence[ReferenceLabel]) -> dict[str, int]:
    counter: Counter[str] = Counter()
    for label in labels:
        if label.eligibility is Eligibility.INCLUDED:
            continue
        counter[label.exclusion_reason_code or "UNSPECIFIED"] += 1
    return dict(sorted(counter.items()))


def evaluate_dataset(dataset: Sequence[DatasetItem], seed: int) -> EvaluationReport:
    """Run the K audit over the dataset and return per-rule + micro metrics."""
    targets: list[ExpectedTarget] = []
    labels: list[ReferenceLabel] = []
    predictions: dict[_Key, PredictionRow] = {}

    for item in dataset:
        ledger = run_k_audit(item.document)
        predictions.update(predictions_from_ledger(item.sample_id, ledger, RULE_VERSION))
        labels.extend(item.labels)
        targets.extend(ExpectedTarget(item.sample_id, code, RULE_VERSION) for code in K_CODES)

    reference_labels = labels_by_key(labels)
    mode = str(MODE_K)

    per_rule = tuple(
        _rule_report(code, mode, reference_labels, predictions, targets) for code in K_CODES
    )
    micro_tally = join_and_tally(targets, reference_labels, predictions)

    return EvaluationReport(
        seed=seed,
        item_count=len(dataset),
        per_rule=per_rule,
        micro_tally=micro_tally,
        micro_metrics=BinaryMetrics.from_tally(micro_tally),
        exclusion_reason_counts=_exclusion_reason_counts(labels),
    )


def evaluate_by_split(dataset: Sequence[DatasetItem], seed: int) -> dict[Split, EvaluationReport]:
    """Evaluate each split on its own, reusing ``evaluate_dataset`` per subset.

    Group integrity holds because the split is assigned per origin group, so a
    counterfactual pair never crosses a split boundary (docs/08 section 5). Every
    split is reported even when a subset is empty, rather than dropped silently.

    HOLDOUT is the frozen final set (docs/08 section 3.1): its metrics are for a
    final read, never a signal to tune against. Reporting it does not tune it.
    """
    return {
        split: evaluate_dataset([item for item in dataset if item.split is split], seed)
        for split in Split
    }


@dataclass(frozen=True)
class RuleSupport:
    """Reference-label support for one rule in one split (not predictions).

    Answers whether a rule actually has decidable PASS/FAIL examples (and how many
    genuine ambiguities) in a given split, so an undefined per-split metric can be
    read as "no support here" rather than a silent gap.
    """

    rule_code: str
    split: str
    n_pass: int
    n_fail: int
    n_ambiguous: int


def label_support(dataset: Sequence[DatasetItem]) -> tuple[RuleSupport, ...]:
    """Count PASS / FAIL / AMBIGUOUS reference labels per (rule, split).

    Returns the full 18-rule by 3-split grid in canonical order, so a zero FAIL
    count in a split is visible rather than an absent row.
    """
    counts: dict[tuple[str, str], list[int]] = {}
    for item in dataset:
        split_value = str(item.split)
        for label in item.labels:
            bucket = counts.setdefault((label.rule_code, split_value), [0, 0, 0])
            if label.eligibility is not Eligibility.INCLUDED:
                bucket[2] += 1
            elif label.reference_decision is Decision.FAIL:
                bucket[1] += 1
            else:
                bucket[0] += 1

    rows: list[RuleSupport] = []
    for rule_code in K_CODES:
        for split in Split:
            n_pass, n_fail, n_ambiguous = counts.get((rule_code, str(split)), [0, 0, 0])
            rows.append(RuleSupport(rule_code, str(split), n_pass, n_fail, n_ambiguous))
    return tuple(rows)
