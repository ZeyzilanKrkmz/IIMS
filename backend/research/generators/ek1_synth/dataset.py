"""Assemble the synthetic dataset from scenarios, oracle and split (docs/08 4-5).

``build_dataset`` is pure and deterministic: for a given seed it always yields the
same items, sample ids, content hashes and split assignment (docs/08 EV-T04).
Sample ids are assigned in a stable sorted order and deliberately do NOT encode
the defect type, so an id never leaks ground truth (docs/08 section 4.3).
"""

from __future__ import annotations

import hashlib
from dataclasses import dataclass

from app.modules.intelligence.evaluation.join import ReferenceLabel
from app.modules.intelligence.rules.audit.document import Ek1Document

from . import oracle
from .builders import build_document
from .model import Scenario, VariantKind
from .profiles import profile_for_group, window_for_group
from .scenarios import SCENARIOS
from .split import Split, assign_splits_stratified

# One replica group per split, placed deterministically, so every rule has FAIL
# support in each split (ADR-0003 decision 5). Keep this equal to the split count.
REPLICAS_PER_TEMPLATE = len(Split)

# A scenario whose variants override an absolute internship date (M12 start/end,
# M21 approval) is authored against the canonical window and must keep it; every
# other group may vary its window (the variant outcome is window-independent).
_DATE_OVERRIDE_FIELDS = frozenset({"start_date", "end_date", "approval_date"})


def _is_date_pinned(scenario: Scenario) -> bool:
    return any(
        field in _DATE_OVERRIDE_FIELDS
        for variant in scenario.variants
        for field in variant.overrides
    )


def content_sha256(document: Ek1Document) -> str:
    """Deterministic content hash of a document's canonical representation.

    The frozen dataclass ``repr`` is stable and field-ordered, which is enough for
    reproducibility checks within this slice; byte-level PDF determinism is a
    later (render) concern (docs/08 section 4.1).
    """
    return hashlib.sha256(repr(document).encode("utf-8")).hexdigest()


@dataclass(frozen=True)
class DatasetItem:
    """One generated document with its split, labels and provenance."""

    sample_id: str
    scenario_code: str
    origin_group_id: str
    variant_id: str
    kind: VariantKind
    split: Split
    document: Ek1Document
    labels: tuple[ReferenceLabel, ...]
    content_sha256: str


def _replica_group_id(base_group_id: str, index: int) -> str:
    """Replica group id for one template, e.g. ``G001`` -> ``G001-R0``."""
    return f"{base_group_id}-R{index}"


def build_dataset(seed: int) -> tuple[DatasetItem, ...]:
    """Build the full synthetic dataset deterministically for ``seed``.

    Each scenario template is replicated into ``REPLICAS_PER_TEMPLATE`` independent
    groups (one per split, each with its own profile so content hashes differ), and
    the splits are assigned rule-stratified so every rule has support in each split.
    """
    replica_groups = {
        scenario.origin_group_id: [
            _replica_group_id(scenario.origin_group_id, index)
            for index in range(REPLICAS_PER_TEMPLATE)
        ]
        for scenario in SCENARIOS
    }
    splits = assign_splits_stratified(replica_groups, seed)

    # Stable order for sample-id assignment: (replica group, variant). Seed-independent.
    ordered = sorted(
        (
            (scenario, replica_id, variant)
            for scenario in SCENARIOS
            for replica_id in replica_groups[scenario.origin_group_id]
            for variant in scenario.variants
        ),
        key=lambda triple: (triple[1], triple[2].variant_id),
    )

    pinned_by_group = {
        replica_id: _is_date_pinned(scenario)
        for scenario in SCENARIOS
        for replica_id in replica_groups[scenario.origin_group_id]
    }

    items: list[DatasetItem] = []
    for index, (scenario, replica_id, variant) in enumerate(ordered, start=1):
        sample_id = f"SYN-{index:04d}"
        profile = profile_for_group(replica_id, seed)
        window = window_for_group(replica_id, seed, pinned=pinned_by_group[replica_id])
        document = build_document(variant, profile, window)
        items.append(
            DatasetItem(
                sample_id=sample_id,
                scenario_code=scenario.scenario_code,
                origin_group_id=replica_id,
                variant_id=variant.variant_id,
                kind=variant.kind,
                split=splits[replica_id],
                document=document,
                labels=oracle.labels_for_variant(sample_id, variant),
                content_sha256=content_sha256(document),
            )
        )
    return tuple(items)
