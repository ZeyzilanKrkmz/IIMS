"""EK-1 synthetic generator: reproducibility, oracle independence and scoring.

The load-bearing test is ``test_oracle_agrees_with_validators``: it re-runs the
real K validators over every generated document and asserts they agree with the
independently authored oracle. This is the docs/08 EV-T05 guard - it fails if a
defect accidentally disturbs a second rule (unintended second defect) or if an
oracle row is simply wrong. The oracle code path itself never calls a validator.
"""

import unittest

from app.modules.intelligence.evaluation.join import (
    Eligibility,
    ExpectedTarget,
    join_and_tally,
    predictions_from_ledger,
)
from app.modules.intelligence.evaluation.metrics import BinaryMetrics
from app.modules.intelligence.evaluation.reference import labels_by_key
from app.modules.intelligence.rules.audit.pipeline import run_k_audit
from app.modules.intelligence.rules.contracts import Decision, Disposition
from research.generators.ek1_synth.dataset import REPLICAS_PER_TEMPLATE, build_dataset
from research.generators.ek1_synth.model import VariantKind
from research.generators.ek1_synth.oracle import K_CODES

_SEED = 20261230


class GeneratorTest(unittest.TestCase):
    def test_build_is_deterministic(self):
        # docs/08 EV-T04: same seed -> identical ids, content hashes and splits.
        self.assertEqual(build_dataset(_SEED), build_dataset(_SEED))

    def test_sample_ids_unique_and_do_not_leak_defect(self):
        dataset = build_dataset(_SEED)
        ids = [item.sample_id for item in dataset]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(all(sid.startswith("SYN-") for sid in ids))
        # The defect/variant must not be encoded in the model-visible id.
        self.assertTrue(all("FAIL" not in sid and "blank" not in sid for sid in ids))

    def test_group_variants_share_one_split(self):
        dataset = build_dataset(_SEED)
        by_group: dict[str, set[str]] = {}
        for item in dataset:
            by_group.setdefault(item.origin_group_id, set()).add(item.split.value)
        self.assertTrue(all(len(splits) == 1 for splits in by_group.values()))

    def test_anchor_is_all_pass(self):
        dataset = build_dataset(_SEED)
        anchors = [i for i in dataset if i.kind is VariantKind.COMPLIANT]
        # The anchor template is replicated once per split.
        self.assertEqual(len(anchors), REPLICAS_PER_TEMPLATE)
        for anchor in anchors:
            self.assertEqual(len(anchor.labels), 18)
            self.assertTrue(
                all(label.reference_decision is Decision.PASS for label in anchor.labels)
            )

    def test_oracle_agrees_with_validators(self):
        for item in build_dataset(_SEED):
            by_code = {c.rule_code: c for c in run_k_audit(item.document)}
            for label in item.labels:
                candidate = by_code[label.rule_code]
                if label.eligibility is Eligibility.INCLUDED:
                    self.assertIs(
                        candidate.disposition,
                        Disposition.DECIDED,
                        f"{item.sample_id}/{label.rule_code} expected a decision",
                    )
                    self.assertIs(
                        candidate.decision,
                        label.reference_decision,
                        f"{item.sample_id}/{label.rule_code} oracle vs validator mismatch",
                    )
                else:
                    # Genuine ambiguity: the validator must abstain, not decide.
                    self.assertIs(
                        candidate.disposition,
                        Disposition.NEEDS_REVIEW,
                        f"{item.sample_id}/{label.rule_code} expected abstention",
                    )

    def test_every_k_rule_has_pass_evidence(self):
        # The all-PASS anchor guarantees one PASS observation per K rule.
        dataset = build_dataset(_SEED)
        passing_rules = {
            label.rule_code
            for item in dataset
            for label in item.labels
            if label.reference_decision is Decision.PASS
        }
        self.assertEqual(passing_rules, set(K_CODES))

    def test_end_to_end_scoring_is_perfect(self):
        dataset = build_dataset(_SEED)
        expected_tp = sum(
            1
            for item in dataset
            for label in item.labels
            if label.eligibility is Eligibility.INCLUDED
            and label.reference_decision is Decision.FAIL
        )
        expected_unknown = sum(
            1
            for item in dataset
            for label in item.labels
            if label.eligibility is not Eligibility.INCLUDED
        )

        targets = []
        predictions = {}
        all_labels = []
        for item in dataset:
            ledger = run_k_audit(item.document)
            predictions.update(predictions_from_ledger(item.sample_id, ledger))
            all_labels.extend(item.labels)
            targets.extend(ExpectedTarget(item.sample_id, code, "1") for code in K_CODES)

        tally = join_and_tally(targets, labels_by_key(all_labels), predictions)
        metrics = BinaryMetrics.from_tally(tally)

        self.assertEqual(tally.confusion.fp, 0)
        self.assertEqual(tally.confusion.fn, 0)
        self.assertEqual(tally.confusion.tp, expected_tp)
        self.assertEqual(tally.unknown, expected_unknown)
        self.assertEqual(metrics.accuracy, 1.0)
        self.assertEqual(metrics.decision_coverage, 1.0)


if __name__ == "__main__":
    unittest.main()
