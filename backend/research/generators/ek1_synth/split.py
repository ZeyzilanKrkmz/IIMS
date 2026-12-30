"""Deterministic group-stratified split assignment (docs/08 section 5).

The split unit is the ``origin_group_id``, never the individual document: all
variants of one base scenario are assigned together, so a counterfactual pair
never leaks across DEV / BENCHMARK / HOLDOUT. Assignment is a seeded shuffle over
the stably-sorted group ids, so the same seed always yields the same split.
"""

from __future__ import annotations

import random
from collections.abc import Iterable, Mapping, Sequence
from enum import StrEnum

# Target proportions (docs/08 section 3.1): 50 % selection / 25 % tuning /
# 25 % frozen final.
_DEV_FRACTION = 0.5
_BENCHMARK_FRACTION = 0.25


class Split(StrEnum):
    DEV = "DEV"
    BENCHMARK = "BENCHMARK"
    HOLDOUT = "HOLDOUT"


def assign_splits(group_ids: Iterable[str], seed: int) -> dict[str, Split]:
    """Assign each distinct origin group to a split, deterministically.

    Groups are sorted first so the shuffle input is stable, then shuffled with a
    seeded RNG so the partition is reproducible for a given seed. With very few
    groups the proportions are approximate; exact per-split support is reported
    from the manifest rather than guaranteed here (docs/08 section 3.1).
    """
    ordered = sorted(set(group_ids))
    rng = random.Random(seed)
    rng.shuffle(ordered)

    total = len(ordered)
    n_dev = round(total * _DEV_FRACTION)
    n_benchmark = round(total * _BENCHMARK_FRACTION)

    assignment: dict[str, Split] = {}
    for index, group_id in enumerate(ordered):
        if index < n_dev:
            assignment[group_id] = Split.DEV
        elif index < n_dev + n_benchmark:
            assignment[group_id] = Split.BENCHMARK
        else:
            assignment[group_id] = Split.HOLDOUT
    return assignment


def assign_splits_stratified(
    replica_groups: Mapping[str, Sequence[str]], seed: int
) -> dict[str, Split]:
    """Place one replica of each template in each split (rule-stratified split).

    ``replica_groups`` maps a base template id to its replica group ids, exactly
    one per split. For each template the splits are seeded-shuffled and zipped with
    the sorted replica ids, so every split receives exactly one replica of every
    template. Per-template (hence per-rule) support is therefore guaranteed in each
    split, while a whole group still lives in a single split, so no counterfactual
    pair leaks across splits (docs/08 section 5; ADR-0003 decision 5).

    Unlike ``assign_splits`` this yields equal thirds rather than 50/25/25: the
    guarantee needs one replica per split, and three replicas split evenly.
    """
    splits = list(Split)
    assignment: dict[str, Split] = {}
    for template_id in sorted(replica_groups):
        replicas = sorted(replica_groups[template_id])
        if len(replicas) != len(splits):
            raise ValueError(
                f"template {template_id!r} needs {len(splits)} replicas, got {len(replicas)}"
            )
        shuffled = splits[:]
        random.Random(f"{template_id}:{seed}").shuffle(shuffled)
        for group_id, split in zip(replicas, shuffled, strict=True):
            assignment[group_id] = split
    return assignment
