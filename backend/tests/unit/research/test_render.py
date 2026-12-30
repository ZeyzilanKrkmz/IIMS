"""Tests for rendering an EvaluationReport to CSV / JSON (research.reporting.render)."""

from __future__ import annotations

import csv
import io
import json
import unittest

from research.generators.ek1_synth.dataset import REPLICAS_PER_TEMPLATE, build_dataset
from research.generators.ek1_synth.oracle import AMBIGUOUS_REASON, K_CODES
from research.generators.ek1_synth.split import Split
from research.reporting import render
from research.reporting.report import evaluate_by_split, evaluate_dataset, label_support

_SEED = 20261230


class RenderTest(unittest.TestCase):
    def setUp(self) -> None:
        self.dataset = build_dataset(_SEED)
        self.report = evaluate_dataset(self.dataset, _SEED)

    def test_per_rule_csv_has_a_row_per_rule_plus_micro(self) -> None:
        rows = list(csv.DictReader(io.StringIO(render.per_rule_metrics_csv(self.report))))
        self.assertEqual(len(rows), len(K_CODES) + 1)
        self.assertEqual(tuple(r["rule_code"] for r in rows[:-1]), K_CODES)
        self.assertEqual(rows[-1]["rule_code"], "MICRO")

    def test_micro_row_is_perfect(self) -> None:
        rows = list(csv.DictReader(io.StringIO(render.per_rule_metrics_csv(self.report))))
        micro = rows[-1]
        self.assertEqual(micro["fp"], "0")
        self.assertEqual(micro["fn"], "0")
        self.assertEqual(micro["accuracy"], "1.0000")
        self.assertEqual(micro["coverage"], "1.0000")

    def test_coverage_csv_reports_ambiguous_reason(self) -> None:
        rows = {r[0]: r[1] for r in csv.reader(io.StringIO(render.coverage_csv(self.report)))}
        self.assertIn(AMBIGUOUS_REASON, rows)
        self.assertEqual(int(rows[AMBIGUOUS_REASON]), self.report.micro_tally.unknown)

    def test_summary_json_round_trips(self) -> None:
        payload = json.loads(render.summary_json(self.report))
        self.assertEqual(payload["seed"], _SEED)
        self.assertEqual(payload["micro"]["fp"], 0)
        self.assertEqual(payload["micro"]["metrics"]["accuracy"], 1.0)
        self.assertEqual(
            payload["exclusion_reason_counts"][AMBIGUOUS_REASON], self.report.micro_tally.unknown
        )

    def test_run_config_json_carries_provenance(self) -> None:
        payload = json.loads(render.run_config_json(self.report))
        self.assertEqual(payload["seed"], _SEED)
        self.assertTrue(payload["generator_version"])
        self.assertEqual(payload["label_provenance"], "SYNTHETIC_ORACLE")

    def test_undefined_metric_renders_as_na(self) -> None:
        self.assertEqual(render._metric(None), "NA")
        self.assertEqual(render._metric(0.5), "0.5000")

    def test_per_split_csv_has_a_row_per_split(self) -> None:
        split_reports = evaluate_by_split(self.dataset, _SEED)
        rows = list(csv.DictReader(io.StringIO(render.per_split_metrics_csv(split_reports))))
        self.assertEqual([r["split"] for r in rows], [str(s) for s in Split])
        for row in rows:
            self.assertEqual(row["fp"], "0")
            self.assertEqual(row["fn"], "0")

    def test_support_csv_is_the_full_grid(self) -> None:
        rows = list(csv.DictReader(io.StringIO(render.support_csv(label_support(self.dataset)))))
        self.assertEqual(len(rows), len(K_CODES) * len(Split))
        self.assertEqual(sum(int(r["n_fail"]) for r in rows), 36 * REPLICAS_PER_TEMPLATE)


if __name__ == "__main__":
    unittest.main()
