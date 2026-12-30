"""Dataset manifest and reference-label serialization (docs/08 sections 6.2, 7).

The manifest is synthetic-safe metadata only: no raw field values, no PII, opaque
sample ids. Reference labels are written through the backend's own fixed-schema
writer so the generator and the evaluator agree on one CSV contract.
"""

from __future__ import annotations

from typing import Any

from app.modules.intelligence.evaluation.reference import write_reference_labels

from .dataset import DatasetItem

# Generator build tag. This is NOT a git commit: pinning the exact commit into the
# manifest is deferred to the build CLI / DB-publish step (docs/08 section 7).
GENERATOR_VERSION: str = "ek1-synth-v0.1"
PROTOCOL_VERSION: str = "ek1-eval-v0.1"
DATASET_KEY: str = "ek1-synth-core"
ORIGIN_TYPE: str = "SYNTHETIC"


def build_manifest(dataset: tuple[DatasetItem, ...], seed: int) -> dict[str, Any]:
    """Build the synthetic-safe dataset manifest (docs/08 section 7 shape)."""
    return {
        "dataset_key": DATASET_KEY,
        "revision_no": 1,
        "origin_type": ORIGIN_TYPE,
        "protocol_version": PROTOCOL_VERSION,
        "generator_version": GENERATOR_VERSION,
        "split_seed": seed,
        "item_count": len(dataset),
        "items": [
            {
                "sample_id": item.sample_id,
                "sha256": item.content_sha256,
                "origin_group_id": item.origin_group_id,
                "split": item.split.value,
                "inclusion_status": "INCLUDED",
                # Scenario/variant is provenance, kept out of anything a model sees.
                "provenance_ref": f"{item.scenario_code}:{item.variant_id}",
            }
            for item in dataset
        ],
    }


def reference_csv(dataset: tuple[DatasetItem, ...]) -> str:
    """Serialize every item's reference labels to one fixed-schema CSV."""
    labels = [label for item in dataset for label in item.labels]
    return write_reference_labels(labels)
