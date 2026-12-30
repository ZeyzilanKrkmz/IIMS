"""Manifest and reference-CSV serialization (docs/08 sections 6.2, 7)."""

import unittest

from app.modules.intelligence.evaluation.reference import read_reference_labels
from research.generators.ek1_synth.dataset import build_dataset
from research.generators.ek1_synth.manifest import build_manifest, reference_csv

_SEED = 20261230


class ManifestTest(unittest.TestCase):
    def setUp(self):
        self.dataset = build_dataset(_SEED)

    def test_manifest_item_count_matches_dataset(self):
        manifest = build_manifest(self.dataset, _SEED)
        self.assertEqual(manifest["item_count"], len(self.dataset))
        self.assertEqual(len(manifest["items"]), len(self.dataset))
        self.assertEqual(manifest["split_seed"], _SEED)

    def test_manifest_items_carry_hash_and_split(self):
        manifest = build_manifest(self.dataset, _SEED)
        for item in manifest["items"]:
            self.assertEqual(len(item["sha256"]), 64)
            self.assertIn(item["split"], {"DEV", "BENCHMARK", "HOLDOUT"})

    def test_reference_csv_round_trips(self):
        csv_text = reference_csv(self.dataset)
        labels = read_reference_labels(csv_text)
        expected = tuple(label for item in self.dataset for label in item.labels)
        self.assertEqual(labels, expected)


if __name__ == "__main__":
    unittest.main()
