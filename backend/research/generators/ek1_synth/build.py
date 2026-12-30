"""CLI entry point for the EK-1 synthetic generator (docs/08 sections 7, 12).

Writes the reference-label CSV and the dataset manifest to an output directory.
The default output lives under ``private-data/`` which the gate requires to be
git-ignored, so generated artifacts never enter version control. The data itself
is synthetic and carries no PII; keeping it out of git is hygiene, not secrecy.

Usage:
    python -m research.generators.ek1_synth.build --seed 20261230
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from .dataset import build_dataset
from .manifest import build_manifest, reference_csv

_DEFAULT_SEED = 20261230
# Repo root is four parents up from this file (ek1_synth/generators/research/backend),
# so the default output is stable regardless of the current working directory.
_REPO_ROOT = Path(__file__).resolve().parents[4]
_DEFAULT_OUT = _REPO_ROOT / "private-data" / "datasets" / "ek1-synth"


def write_dataset(seed: int, out_dir: Path) -> Path:
    """Build the dataset and write manifest.json and reference_labels.csv."""
    dataset = build_dataset(seed)
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(
        json.dumps(build_manifest(dataset, seed), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (out_dir / "reference_labels.csv").write_text(reference_csv(dataset), encoding="utf-8")
    return out_dir


def main(argv: list[str] | None = None) -> int:
    """Parse arguments and write the dataset to disk."""
    parser = argparse.ArgumentParser(description="EK-1 synthetic dataset generator")
    parser.add_argument("--seed", type=int, default=_DEFAULT_SEED, help="Split seed.")
    parser.add_argument(
        "--out", type=Path, default=_DEFAULT_OUT, help="Output directory for the dataset."
    )
    args = parser.parse_args(argv)
    out_dir = write_dataset(args.seed, args.out)
    print(f"Wrote synthetic dataset to {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
