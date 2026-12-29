"""Binary classification metrics with FAIL as the positive class (docs/08 9.1).

Every ratio returns None (not 0 or 1) when its denominator is zero, so an
undefined metric is reported as N/A rather than a misleading value (docs/08 9.1:
"coverage denominator 0 -> N/A"). N = TP+TN+FP+FN is the decided count only;
reviews, errors, NOT_EVALUATED and missing predictions are availability failures,
tracked separately and never counted as wrong binary answers.
"""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class ConfusionCounts:
    """Confusion counts over decided, eligible targets (FAIL = positive)."""

    tp: int = 0  # reference FAIL, predicted FAIL
    tn: int = 0  # reference PASS, predicted PASS
    fp: int = 0  # reference PASS, predicted FAIL
    fn: int = 0  # reference FAIL, predicted PASS

    @property
    def n_decided(self) -> int:
        return self.tp + self.tn + self.fp + self.fn


@dataclass(frozen=True)
class EvaluationTally:
    """Full accounting for one evaluation run (docs/08 section 8)."""

    n_expected: int
    n_eligible: int
    confusion: ConfusionCounts
    # Non-decided eligible outcomes (availability failures).
    review: int = 0
    error: int = 0
    not_evaluated: int = 0
    missing: int = 0
    unexpected_na: int = 0
    version_mismatch: int = 0
    # Non-eligible accounting.
    excluded: int = 0
    unknown: int = 0
    # Eligible reference-FAIL targets that were not decided (for lower-bound recall).
    eligible_fail_nondecided: int = 0


def _ratio(numerator: int, denominator: int) -> float | None:
    """Return numerator/denominator, or None when the denominator is zero."""
    if denominator == 0:
        return None
    return numerator / denominator


@dataclass(frozen=True)
class BinaryMetrics:
    """Derived binary metrics; any field is None when undefined (N/A)."""

    accuracy: float | None
    precision: float | None
    recall: float | None
    f1: float | None
    specificity: float | None
    false_positive_rate: float | None
    false_negative_rate: float | None
    balanced_accuracy: float | None
    decision_coverage: float | None
    selective_risk: float | None
    end_to_end_correct: float | None
    lower_bound_invalid_detection: float | None
    reference_label_coverage: float | None

    @classmethod
    def from_tally(cls, tally: EvaluationTally) -> BinaryMetrics:
        counts = tally.confusion
        tp, tn, fp, fn = counts.tp, counts.tn, counts.fp, counts.fn
        decided = counts.n_decided

        recall = _ratio(tp, tp + fn)
        specificity = _ratio(tn, tn + fp)
        balanced = None if recall is None or specificity is None else (recall + specificity) / 2

        # All eligible reference-FAIL targets, decided or not (conservative recall).
        all_eligible_fail = tp + fn + tally.eligible_fail_nondecided

        return cls(
            accuracy=_ratio(tp + tn, decided),
            precision=_ratio(tp, tp + fp),
            recall=recall,
            f1=_ratio(2 * tp, 2 * tp + fp + fn),
            specificity=specificity,
            false_positive_rate=_ratio(fp, fp + tn),
            false_negative_rate=_ratio(fn, fn + tp),
            balanced_accuracy=balanced,
            decision_coverage=_ratio(decided, tally.n_eligible),
            selective_risk=_ratio(fp + fn, decided),
            end_to_end_correct=_ratio(tp + tn, tally.n_eligible),
            lower_bound_invalid_detection=_ratio(tp, all_eligible_fail),
            reference_label_coverage=_ratio(tally.n_eligible, tally.n_expected),
        )
