"""Tests for the synthetic-dataset evaluation report (research.reporting.report).

The generator is self-consistent by construction (the oracle agrees with the
validators, EV-T05), so a correct evaluation of it must be perfect on the scored
pairs: no false positives or negatives, full decision coverage. These tests pin
that, plus the per-rule / micro reconciliation and the exclusion-reason counts.
"""

from __future__ import annotations

import unittest

from app.modules.intelligence.rules.manifest import MODE_K
from research.generators.ek1_synth.dataset import REPLICAS_PER_TEMPLATE, build_dataset
from research.generators.ek1_synth.oracle import AMBIGUOUS_REASON, K_CODES
from research.generators.ek1_synth.split import Split
from research.reporting.report import evaluate_by_split, evaluate_dataset, label_support

# Per-template FAIL / AMBIGUOUS label counts (one template set), scaled by replicas.
_FAIL_PER_TEMPLATE = 36
_AMBIGUOUS_PER_TEMPLATE = 17

_SEED = 20261230


class ReportTest(unittest.TestCase):
    def setUp(self) -> None:
        self.dataset = build_dataset(_SEED)
        self.report = evaluate_dataset(self.dataset, _SEED)

    def test_per_rule_covers_every_k_rule_in_order(self) -> None:
        codes = tuple(rule.rule_code for rule in self.report.per_rule)
        self.assertEqual(codes, K_CODES)
        for rule in self.report.per_rule:
            self.assertEqual(rule.mode, str(MODE_K))

    def test_scored_pairs_are_perfect(self) -> None:
        # The oracle and the validators agree, so every scored pair is correct.
        confusion = self.report.micro_tally.confusion
        self.assertEqual(confusion.fp, 0)
        self.assertEqual(confusion.fn, 0)
        self.assertEqual(self.report.micro_metrics.accuracy, 1.0)
        self.assertEqual(self.report.micro_metrics.decision_coverage, 1.0)

    def test_micro_reconciles_with_per_rule(self) -> None:
        # Pooling the per-rule tallies must reproduce the micro tally exactly.
        self.assertEqual(
            self.report.micro_tally.n_expected,
            sum(rule.tally.n_expected for rule in self.report.per_rule),
        )
        self.assertEqual(
            self.report.micro_tally.confusion.tp,
            sum(rule.tally.confusion.tp for rule in self.report.per_rule),
        )
        self.assertEqual(
            self.report.micro_tally.unknown,
            sum(rule.tally.unknown for rule in self.report.per_rule),
        )

    def test_one_target_per_document_per_rule(self) -> None:
        self.assertEqual(self.report.micro_tally.n_expected, len(self.dataset) * len(K_CODES))

    def test_ambiguous_labels_are_unknown_not_scored(self) -> None:
        # AMBIGUOUS rows never become a binary pair; they are UNKNOWN coverage.
        ambiguous = self.report.exclusion_reason_counts.get(AMBIGUOUS_REASON, 0)
        self.assertGreater(ambiguous, 0)
        self.assertEqual(self.report.micro_tally.unknown, ambiguous)
        # No reference-FAIL target was left undecided (lower-bound recall is tight).
        self.assertEqual(self.report.micro_tally.eligible_fail_nondecided, 0)


class SplitReportTest(unittest.TestCase):
    def setUp(self) -> None:
        self.dataset = build_dataset(_SEED)
        self.split_reports = evaluate_by_split(self.dataset, _SEED)

    def test_every_split_is_reported(self) -> None:
        self.assertEqual(set(self.split_reports), set(Split))

    def test_split_item_counts_sum_to_total(self) -> None:
        self.assertEqual(sum(r.item_count for r in self.split_reports.values()), len(self.dataset))

    def test_split_tp_sums_to_overall(self) -> None:
        overall = evaluate_dataset(self.dataset, _SEED)
        self.assertEqual(
            sum(r.micro_tally.confusion.tp for r in self.split_reports.values()),
            overall.micro_tally.confusion.tp,
        )

    def test_each_split_is_perfect_on_scored_pairs(self) -> None:
        # Self-consistency holds within every split, not just pooled.
        for report in self.split_reports.values():
            self.assertEqual(report.micro_tally.confusion.fp, 0)
            self.assertEqual(report.micro_tally.confusion.fn, 0)


class LabelSupportTest(unittest.TestCase):
    def setUp(self) -> None:
        self.support = label_support(build_dataset(_SEED))

    def test_full_rule_by_split_grid(self) -> None:
        self.assertEqual(len(self.support), len(K_CODES) * len(Split))
        keys = {(row.rule_code, row.split) for row in self.support}
        self.assertEqual(len(keys), len(self.support))

    def test_support_totals_match_the_dataset(self) -> None:
        # Pooling the grid reproduces the dataset's FAIL / AMBIGUOUS label totals.
        self.assertEqual(
            sum(row.n_fail for row in self.support), _FAIL_PER_TEMPLATE * REPLICAS_PER_TEMPLATE
        )
        self.assertEqual(
            sum(row.n_ambiguous for row in self.support),
            _AMBIGUOUS_PER_TEMPLATE * REPLICAS_PER_TEMPLATE,
        )

    def test_every_rule_has_fail_support_in_every_split(self) -> None:
        # The point of rule-stratified replication: no split is missing a rule's FAIL.
        fail_splits: dict[str, set[str]] = {}
        for row in self.support:
            if row.n_fail > 0:
                fail_splits.setdefault(row.rule_code, set()).add(row.split)
        failing_rules = [code for code in K_CODES if self._rule_has_any_fail(code)]
        for code in failing_rules:
            self.assertEqual(
                fail_splits.get(code, set()),
                {str(split) for split in Split},
                f"{code} lacks FAIL support in some split",
            )

    def _rule_has_any_fail(self, rule_code: str) -> bool:
        return any(row.rule_code == rule_code and row.n_fail > 0 for row in self.support)


if __name__ == "__main__":
    unittest.main()
