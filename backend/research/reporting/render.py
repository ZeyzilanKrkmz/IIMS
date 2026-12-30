"""Render an EvaluationReport to CSV / JSON text (docs/08 section 12).

Pure serialization: every function takes a finished report and returns text, so
the CLI stays a thin writer and the formatting is unit-testable without touching
the filesystem. Undefined metrics (a zero denominator) render as ``NA`` in CSV
and ``null`` in JSON, never as a misleading 0 or 1 (docs/08 section 9.1).
"""

from __future__ import annotations

import csv
import io
import json
from collections.abc import Mapping, Sequence

from app.modules.intelligence.evaluation.metrics import BinaryMetrics, EvaluationTally

from ..generators.ek1_synth.manifest import GENERATOR_VERSION
from ..generators.ek1_synth.oracle import RULE_VERSION
from ..generators.ek1_synth.split import Split
from .report import EvaluationReport, RuleSupport

_LABEL_PROVENANCE = "SYNTHETIC_ORACLE"

# Shared count + metric column tail, reused by the per-rule and per-split tables.
_METRIC_COLUMNS = (
    "n_expected",
    "n_eligible",
    "n_decided",
    "tp",
    "tn",
    "fp",
    "fn",
    "review",
    "error",
    "not_evaluated",
    "missing",
    "unexpected_na",
    "accuracy",
    "precision",
    "recall",
    "f1",
    "coverage",
)

_PER_RULE_HEADER = ("rule_code", "mode", *_METRIC_COLUMNS)
_PER_SPLIT_HEADER = ("split", "item_count", *_METRIC_COLUMNS)
_SUPPORT_HEADER = ("rule_code", "split", "n_pass", "n_fail", "n_ambiguous")


def _metric(value: float | None) -> str:
    """Format a ratio for CSV: four decimals, or NA when undefined."""
    return "NA" if value is None else f"{value:.4f}"


def _counts_and_metrics(tally: EvaluationTally, metrics: BinaryMetrics) -> tuple[str, ...]:
    confusion = tally.confusion
    return (
        str(tally.n_expected),
        str(tally.n_eligible),
        str(confusion.n_decided),
        str(confusion.tp),
        str(confusion.tn),
        str(confusion.fp),
        str(confusion.fn),
        str(tally.review),
        str(tally.error),
        str(tally.not_evaluated),
        str(tally.missing),
        str(tally.unexpected_na),
        _metric(metrics.accuracy),
        _metric(metrics.precision),
        _metric(metrics.recall),
        _metric(metrics.f1),
        _metric(metrics.decision_coverage),
    )


def per_rule_metrics_csv(report: EvaluationReport) -> str:
    """One row per K rule plus a pooled MICRO row, fixed column order."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(_PER_RULE_HEADER)
    for rule in report.per_rule:
        writer.writerow((rule.rule_code, rule.mode, *_counts_and_metrics(rule.tally, rule.metrics)))
    writer.writerow(
        ("MICRO", "ALL", *_counts_and_metrics(report.micro_tally, report.micro_metrics))
    )
    return buffer.getvalue()


def per_split_metrics_csv(split_reports: Mapping[Split, EvaluationReport]) -> str:
    """One pooled (micro) row per split, in canonical split order.

    HOLDOUT appears alongside DEV and BENCHMARK; it is the frozen final split and
    its row is a final read, not a tuning signal (docs/08 section 3.1).
    """
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(_PER_SPLIT_HEADER)
    for split in Split:
        report = split_reports[split]
        writer.writerow(
            (
                str(split),
                str(report.item_count),
                *_counts_and_metrics(report.micro_tally, report.micro_metrics),
            )
        )
    return buffer.getvalue()


def support_csv(support: Sequence[RuleSupport]) -> str:
    """Per-(rule, split) reference-label support counts (full grid)."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(_SUPPORT_HEADER)
    for row in support:
        writer.writerow(
            (row.rule_code, row.split, str(row.n_pass), str(row.n_fail), str(row.n_ambiguous))
        )
    return buffer.getvalue()


def coverage_csv(report: EvaluationReport) -> str:
    """Exclusion/unknown reason-code breakdown (ADR-0003)."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(("exclusion_reason_code", "count"))
    for reason, count in report.exclusion_reason_counts.items():
        writer.writerow((reason, str(count)))
    return buffer.getvalue()


def _metrics_dict(metrics: BinaryMetrics) -> dict[str, float | None]:
    return {
        "accuracy": metrics.accuracy,
        "precision": metrics.precision,
        "recall": metrics.recall,
        "f1": metrics.f1,
        "specificity": metrics.specificity,
        "balanced_accuracy": metrics.balanced_accuracy,
        "decision_coverage": metrics.decision_coverage,
        "end_to_end_correct": metrics.end_to_end_correct,
        "lower_bound_invalid_detection": metrics.lower_bound_invalid_detection,
        "reference_label_coverage": metrics.reference_label_coverage,
    }


def summary_json(report: EvaluationReport) -> str:
    """Micro totals, derived metrics and the reason-code breakdown as JSON."""
    tally = report.micro_tally
    confusion = tally.confusion
    payload = {
        "seed": report.seed,
        "item_count": report.item_count,
        "k_rule_count": len(report.per_rule),
        "micro": {
            "n_expected": tally.n_expected,
            "n_eligible": tally.n_eligible,
            "n_decided": confusion.n_decided,
            "tp": confusion.tp,
            "tn": confusion.tn,
            "fp": confusion.fp,
            "fn": confusion.fn,
            "review": tally.review,
            "error": tally.error,
            "not_evaluated": tally.not_evaluated,
            "missing": tally.missing,
            "unexpected_na": tally.unexpected_na,
            "excluded": tally.excluded,
            "unknown": tally.unknown,
            "metrics": _metrics_dict(report.micro_metrics),
        },
        "exclusion_reason_counts": dict(report.exclusion_reason_counts),
    }
    return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"


def run_config_json(report: EvaluationReport) -> str:
    """Provenance of the run: seed, versions and label set (docs/08 section 12)."""
    payload = {
        "seed": report.seed,
        "generator_version": GENERATOR_VERSION,
        "rule_version": RULE_VERSION,
        "label_provenance": _LABEL_PROVENANCE,
        "k_rule_count": len(report.per_rule),
        "item_count": report.item_count,
    }
    return json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
