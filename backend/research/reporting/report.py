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
from app.modules.intelligence.rules.manifest import MODE_K

from ..generators.ek1_synth.dataset import DatasetItem
from ..generators.ek1_synth.oracle import K_CODES, RULE_VERSION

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
