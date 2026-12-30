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
from .model import VariantKind
from .profiles import profile_for_group
from .scenarios import SCENARIOS
from .split import Split, assign_splits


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


def build_dataset(seed: int) -> tuple[DatasetItem, ...]:
    """Build the full synthetic dataset deterministically for ``seed``."""
    group_ids = [scenario.origin_group_id for scenario in SCENARIOS]
    splits = assign_splits(group_ids, seed)

    # Stable order for sample-id assignment: (group, variant). Independent of seed.
    ordered = sorted(
        ((scenario, variant) for scenario in SCENARIOS for variant in scenario.variants),
        key=lambda pair: (pair[0].origin_group_id, pair[1].variant_id),
    )

    items: list[DatasetItem] = []
    for index, (scenario, variant) in enumerate(ordered, start=1):
        sample_id = f"SYN-{index:04d}"
        profile = profile_for_group(scenario.origin_group_id, seed)
        document = build_document(variant, profile)
        items.append(
            DatasetItem(
                sample_id=sample_id,
                scenario_code=scenario.scenario_code,
                origin_group_id=scenario.origin_group_id,
                variant_id=variant.variant_id,
                kind=variant.kind,
                split=splits[scenario.origin_group_id],
                document=document,
                labels=oracle.labels_for_variant(sample_id, variant),
                content_sha256=content_sha256(document),
            )
        )
    return tuple(items)
