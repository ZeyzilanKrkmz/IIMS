"""CLI: build the synthetic dataset, evaluate it and write the report files.

Usage: ``python -m research.reporting.build_report [--seed N] [--out DIR]``

Writes run_config.json, summary.json, per_rule_metrics.csv and coverage.csv under
``<out>/ek1-synth-<seed>/``. The default output root is the git-ignored ``results/``
tree (docs/08 section 12): raw run outputs are never committed, only synthetic.
"""

from __future__ import annotations

import argparse
from pathlib import Path

from ..generators.ek1_synth.dataset import build_dataset
from .render import coverage_csv, per_rule_metrics_csv, run_config_json, summary_json
from .report import evaluate_dataset

_DEFAULT_SEED = 20261230
_RESULTS_ROOT = Path(__file__).resolve().parents[3] / "results"


def _write(out_dir: Path, name: str, text: str) -> None:
    (out_dir / name).write_text(text, encoding="utf-8")


def build_report(seed: int, results_root: Path) -> Path:
    """Evaluate one seeded build and write the four report files; return the dir."""
    report = evaluate_dataset(build_dataset(seed), seed)
    out_dir = results_root / f"ek1-synth-{seed}"
    out_dir.mkdir(parents=True, exist_ok=True)
    _write(out_dir, "run_config.json", run_config_json(report))
    _write(out_dir, "summary.json", summary_json(report))
    _write(out_dir, "per_rule_metrics.csv", per_rule_metrics_csv(report))
    _write(out_dir, "coverage.csv", coverage_csv(report))
    return out_dir


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate the synthetic EK-1 dataset.")
    parser.add_argument("--seed", type=int, default=_DEFAULT_SEED)
    parser.add_argument("--out", type=Path, default=_RESULTS_ROOT)
    args = parser.parse_args()
    out_dir = build_report(args.seed, args.out)
    print(f"Wrote evaluation report to {out_dir}")


if __name__ == "__main__":
    main()
