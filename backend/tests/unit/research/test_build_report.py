"""Smoke test for the report CLI writer (research.reporting.build_report)."""

from __future__ import annotations

import json
import tempfile
import unittest
from pathlib import Path

from research.reporting.build_report import build_report

_SEED = 20261230


class BuildReportTest(unittest.TestCase):
    def test_writes_the_four_report_files(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = build_report(_SEED, Path(tmp))
            names = {p.name for p in out_dir.iterdir()}
            self.assertEqual(
                names,
                {
                    "run_config.json",
                    "summary.json",
                    "per_rule_metrics.csv",
                    "coverage.csv",
                    "split_metrics.csv",
                    "support.csv",
                },
            )
            summary = json.loads((out_dir / "summary.json").read_text(encoding="utf-8"))
            self.assertEqual(summary["seed"], _SEED)
            self.assertEqual(summary["micro"]["fp"], 0)


if __name__ == "__main__":
    unittest.main()
