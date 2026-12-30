"""Reference-label set I/O and validation (docs/08 section 6.2).

The CSV schema is fixed and validated on read so a malformed label set fails
loudly instead of silently skewing metrics. Two protocol rules are enforced
here: an INCLUDED row must carry a binary decision, and a non-INCLUDED row must
NOT carry one (a shared decision is never invented on an excluded/unknown row,
docs/08 section 7).
"""

from __future__ import annotations

import csv
import io
from collections.abc import Iterable, Mapping

from ..rules.contracts import Decision
from .join import ConsensusProvenance, Eligibility, ReferenceLabel

REFERENCE_CSV_HEADER: tuple[str, ...] = (
    "sample_id",
    "rule_code",
    "rule_version",
    "reference_decision",
    "eligibility",
    "consensus_provenance",
    "exclusion_reason_code",
)

_Key = tuple[str, str]


def labels_by_key(labels: Iterable[ReferenceLabel]) -> dict[_Key, ReferenceLabel]:
    """Index labels by (sample_id, rule_code) for the join."""
    index: dict[_Key, ReferenceLabel] = {}
    for label in labels:
        key = (label.sample_id, label.rule_code)
        if key in index:
            raise ValueError(f"duplicate reference label for {key}")
        index[key] = label
    return index


def _validate(label: ReferenceLabel) -> ReferenceLabel:
    included = label.eligibility is Eligibility.INCLUDED
    if included and label.reference_decision is None:
        raise ValueError(
            f"INCLUDED label needs a binary decision: {label.sample_id}/{label.rule_code}"
        )
    if not included and label.reference_decision is not None:
        raise ValueError(
            f"non-INCLUDED label must not carry a decision: {label.sample_id}/{label.rule_code}"
        )
    return label


def write_reference_labels(labels: Iterable[ReferenceLabel]) -> str:
    """Serialize labels to CSV text with the fixed header."""
    buffer = io.StringIO()
    writer = csv.writer(buffer, lineterminator="\n")
    writer.writerow(REFERENCE_CSV_HEADER)
    for label in labels:
        _validate(label)
        writer.writerow(
            (
                label.sample_id,
                label.rule_code,
                label.rule_version,
                "" if label.reference_decision is None else label.reference_decision.value,
                label.eligibility.value,
                "" if label.consensus_provenance is None else label.consensus_provenance.value,
                label.exclusion_reason_code or "",
            )
        )
    return buffer.getvalue()


def _cell(row: Mapping[str, str], name: str) -> str:
    return (row.get(name) or "").strip()


def read_reference_labels(text: str) -> tuple[ReferenceLabel, ...]:
    """Parse and validate CSV text into reference labels."""
    reader = csv.DictReader(io.StringIO(text))
    if tuple(reader.fieldnames or ()) != REFERENCE_CSV_HEADER:
        raise ValueError(f"unexpected reference CSV header: {reader.fieldnames}")

    labels: list[ReferenceLabel] = []
    for row in reader:
        decision_text = _cell(row, "reference_decision")
        provenance_text = _cell(row, "consensus_provenance")
        exclusion_text = _cell(row, "exclusion_reason_code")
        label = ReferenceLabel(
            sample_id=_cell(row, "sample_id"),
            rule_code=_cell(row, "rule_code"),
            rule_version=_cell(row, "rule_version"),
            eligibility=Eligibility(_cell(row, "eligibility")),
            reference_decision=None if decision_text == "" else Decision(decision_text),
            exclusion_reason_code=None if exclusion_text == "" else exclusion_text,
            consensus_provenance=(
                None if provenance_text == "" else ConsensusProvenance(provenance_text)
            ),
        )
        labels.append(_validate(label))
    return tuple(labels)
