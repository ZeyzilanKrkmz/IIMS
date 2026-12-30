"""Synthetic oracle + end-to-end scoring of a MOCK audit (docs/08 sections 3-4, 8-9)."""

import unittest

from app.modules.intelligence.adapters.mock_documents import get_mock_document
from app.modules.intelligence.evaluation.join import (
    ConsensusProvenance,
    Eligibility,
    ExpectedTarget,
    join_and_tally,
    predictions_from_ledger,
)
from app.modules.intelligence.evaluation.metrics import BinaryMetrics
from app.modules.intelligence.evaluation.oracle import oracle_labels
from app.modules.intelligence.evaluation.reference import labels_by_key
from app.modules.intelligence.rules.audit.pipeline import run_k_audit
from app.modules.intelligence.rules.contracts import Decision
from app.modules.intelligence.rules.manifest import MODE_K, specs_for_mode

_SAMPLE = "SYN-1"
_K_CODES = tuple(spec.rule_code for spec in specs_for_mode(MODE_K))


def _score(fixture: str) -> tuple:
    document = get_mock_document(fixture)
    assert document is not None
    ledger = run_k_audit(document)
    predictions = predictions_from_ledger(_SAMPLE, ledger)
    labels = labels_by_key(oracle_labels(_SAMPLE, fixture))
    targets = [ExpectedTarget(_SAMPLE, code, "1") for code in _K_CODES]
    tally = join_and_tally(targets, labels, predictions)
    return tally, BinaryMetrics.from_tally(tally)


class OracleTest(unittest.TestCase):
    def test_valid_fixture_labels_all_included_pass(self):
        labels = oracle_labels(_SAMPLE, "valid-ek1")
        self.assertEqual(len(labels), 18)
        self.assertTrue(all(label.eligibility is Eligibility.INCLUDED for label in labels))
        self.assertTrue(all(label.reference_decision is Decision.PASS for label in labels))
        self.assertTrue(
            all(
                label.consensus_provenance is ConsensusProvenance.SYNTHETIC_ORACLE
                for label in labels
            )
        )

    def test_valid_fixture_scores_perfectly(self):
        tally, metrics = _score("valid-ek1")
        self.assertEqual(tally.n_eligible, 18)
        self.assertEqual(tally.confusion.tn, 18)
        self.assertEqual(metrics.accuracy, 1.0)
        self.assertEqual(metrics.decision_coverage, 1.0)

    def test_defect_fixture_detects_the_fail(self):
        tally, metrics = _score("missing-student-no")
        self.assertEqual(tally.confusion.tp, 1)  # BR-EK1-001 correctly caught
        self.assertEqual(tally.confusion.tn, 17)
        self.assertEqual(tally.confusion.fp, 0)
        self.assertEqual(tally.confusion.fn, 0)
        self.assertEqual(metrics.accuracy, 1.0)
        self.assertEqual(metrics.recall, 1.0)


if __name__ == "__main__":
    unittest.main()
