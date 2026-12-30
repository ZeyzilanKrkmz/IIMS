"""Group-stratified split assignment (docs/08 section 5, EV-T02)."""

import unittest

from research.generators.ek1_synth.split import Split, assign_splits

_GROUPS = ("G000", "G001", "G002", "G004", "G015")


class SplitTest(unittest.TestCase):
    def test_same_seed_is_deterministic(self):
        self.assertEqual(assign_splits(_GROUPS, 7), assign_splits(_GROUPS, 7))

    def test_every_group_assigned_exactly_once(self):
        assignment = assign_splits(_GROUPS, 7)
        self.assertEqual(set(assignment), set(_GROUPS))

    def test_partition_counts_reconcile(self):
        assignment = assign_splits(_GROUPS, 7)
        counts = {split: 0 for split in Split}
        for split in assignment.values():
            counts[split] += 1
        # 5 groups: round(2.5)=2 DEV, round(1.25)=1 BENCHMARK, 2 HOLDOUT.
        self.assertEqual(counts[Split.DEV], 2)
        self.assertEqual(counts[Split.BENCHMARK], 1)
        self.assertEqual(counts[Split.HOLDOUT], 2)

    def test_duplicate_group_ids_collapse(self):
        assignment = assign_splits(("G001", "G001", "G002"), 1)
        self.assertEqual(set(assignment), {"G001", "G002"})


if __name__ == "__main__":
    unittest.main()
