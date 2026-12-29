"""Contract-level tests: the DECIDED <-> binary-decision invariant (INV-11)."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    EvidenceRef,
    FieldObservation,
    ObservationState,
    RuleCandidate,
    collect_evidence_ids,
    k_fail,
    k_pass,
    k_review,
)


class RuleCandidateInvariantTest(unittest.TestCase):
    def test_decided_requires_decision(self):
        with self.assertRaises(ValueError):
            RuleCandidate(
                rule_code="BR-EK1-001",
                validator_key="ek1.student_no.v1",
                mode="K",
                disposition=Disposition.DECIDED,
                decision=None,
                reason_code=reasons.RULE_SATISFIED,
            )

    def test_non_decided_forbids_decision(self):
        with self.assertRaises(ValueError):
            RuleCandidate(
                rule_code="BR-EK1-001",
                validator_key="ek1.student_no.v1",
                mode="K",
                disposition=Disposition.NEEDS_REVIEW,
                decision=Decision.PASS,
                reason_code=reasons.FIELD_UNREADABLE,
            )

    def test_decided_pass_is_constructible(self):
        candidate = RuleCandidate(
            rule_code="BR-EK1-001",
            validator_key="ek1.student_no.v1",
            mode="K",
            disposition=Disposition.DECIDED,
            decision=Decision.PASS,
            reason_code=reasons.RULE_SATISFIED,
        )
        self.assertEqual(candidate.decision, Decision.PASS)


class CandidateFactoryTest(unittest.TestCase):
    def test_k_pass(self):
        c = k_pass("BR-EK1-002", "ek1.student_name.v1")
        self.assertEqual(c.mode, "K")
        self.assertEqual(c.disposition, Disposition.DECIDED)
        self.assertEqual(c.decision, Decision.PASS)
        self.assertEqual(c.reason_code, reasons.RULE_SATISFIED)
        self.assertEqual(c.reason_version, reasons.REASON_CATALOG_VERSION)
        self.assertIsNotNone(c.safe_explanation)

    def test_k_fail(self):
        c = k_fail("BR-EK1-002", "ek1.student_name.v1", reasons.STUDENT_NAME_FORMAT)
        self.assertEqual(c.disposition, Disposition.DECIDED)
        self.assertEqual(c.decision, Decision.FAIL)

    def test_k_review_has_null_decision(self):
        c = k_review("BR-EK1-002", "ek1.student_name.v1", reasons.FIELD_UNREADABLE)
        self.assertEqual(c.disposition, Disposition.NEEDS_REVIEW)
        self.assertIsNone(c.decision)


class EvidenceCollectionTest(unittest.TestCase):
    def test_collects_only_present_locators(self):
        with_ev = FieldObservation(
            field_key="student.number",
            state=ObservationState.PRESENT,
            normalized_value="202613709001",
            evidence=EvidenceRef(field_key="student.number", locator="ev-1"),
        )
        without_ev = FieldObservation(
            field_key="student.email",
            state=ObservationState.PRESENT,
            normalized_value="a@b.co",
        )
        ids = collect_evidence_ids(with_ev, without_ev, None)
        self.assertEqual(ids, ("ev-1",))


if __name__ == "__main__":
    unittest.main()
