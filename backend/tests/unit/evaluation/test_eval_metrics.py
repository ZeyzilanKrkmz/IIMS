"""Metric tests, including the docs/08 section 9.2 worked example (EV-T14)."""

import unittest

from app.modules.intelligence.evaluation.metrics import (
    BinaryMetrics,
    ConfusionCounts,
    EvaluationTally,
)


class WorkedExampleTest(unittest.TestCase):
    """docs/08 section 9.2: 100 expected, 80 eligible, 60 decided."""

    def _tally(self) -> EvaluationTally:
        return EvaluationTally(
            n_expected=100,
            n_eligible=80,
            confusion=ConfusionCounts(tp=20, tn=30, fp=5, fn=5),
            review=12,
            error=3,
            missing=5,
            excluded=12,
            unknown=8,
            eligible_fail_nondecided=10,
        )

    def test_exact_ratios(self):
        metrics = BinaryMetrics.from_tally(self._tally())
        self.assertAlmostEqual(metrics.accuracy, 50 / 60)
        self.assertAlmostEqual(metrics.precision, 0.80)
        self.assertAlmostEqual(metrics.recall, 0.80)
        self.assertAlmostEqual(metrics.f1, 0.80)
        self.assertAlmostEqual(metrics.decision_coverage, 0.75)
        self.assertAlmostEqual(metrics.end_to_end_correct, 0.625)
        self.assertAlmostEqual(metrics.lower_bound_invalid_detection, 20 / 35)
        self.assertAlmostEqual(metrics.reference_label_coverage, 0.80)


class ZeroDenominatorTest(unittest.TestCase):
    """EV-T13: a zero denominator is N/A (None), never an arbitrary 0 or 1."""

    def test_all_none(self):
        tally = EvaluationTally(n_expected=0, n_eligible=0, confusion=ConfusionCounts())
        metrics = BinaryMetrics.from_tally(tally)
        self.assertIsNone(metrics.accuracy)
        self.assertIsNone(metrics.recall)
        self.assertIsNone(metrics.balanced_accuracy)
        self.assertIsNone(metrics.decision_coverage)
        self.assertIsNone(metrics.reference_label_coverage)


if __name__ == "__main__":
    unittest.main()
