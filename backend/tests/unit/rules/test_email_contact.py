"""Tests for M8 (company e-mail) and M17 (supervisor e-mail). Fixtures RE-T008/017."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
    StampContactEvidence,
    StampContactState,
)
from app.modules.intelligence.rules.validators.ek1 import email_contact


def _obs(state, value=None):
    return FieldObservation(field_key="org.email", state=state, normalized_value=value)


class OrgEmailTest(unittest.TestCase):
    def test_present_valid_passes(self):
        result = email_contact.evaluate_org_email(_obs(ObservationState.PRESENT, "info@firma.test"))
        self.assertEqual(result.disposition, Disposition.DECIDED)
        self.assertEqual(result.decision, Decision.PASS)

    def test_present_invalid_fails_format(self):
        result = email_contact.evaluate_org_email(_obs(ObservationState.PRESENT, "info@firma"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.ORG_EMAIL_FORMAT)

    def test_blank_with_legible_stamp_passes_via_exception(self):
        stamp = StampContactEvidence(state=StampContactState.LEGIBLE)
        result = email_contact.evaluate_org_email(_obs(ObservationState.MISSING), stamp)
        self.assertEqual(result.decision, Decision.PASS)
        self.assertEqual(result.reason_code, reasons.ORG_EMAIL_STAMP_EXCEPTION)

    def test_blank_with_established_absence_fails(self):
        stamp = StampContactEvidence(state=StampContactState.ABSENCE_ESTABLISHED)
        result = email_contact.evaluate_org_email(_obs(ObservationState.MISSING), stamp)
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.ORG_EMAIL_MISSING)

    def test_blank_without_stamp_is_review(self):
        result = email_contact.evaluate_org_email(_obs(ObservationState.MISSING))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertIsNone(result.decision)

    def test_blank_with_indeterminate_stamp_is_review(self):
        stamp = StampContactEvidence(state=StampContactState.INDETERMINATE)
        result = email_contact.evaluate_org_email(_obs(ObservationState.MISSING), stamp)
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)

    def test_stamp_does_not_rescue_present_invalid(self):
        stamp = StampContactEvidence(state=StampContactState.LEGIBLE)
        result = email_contact.evaluate_org_email(
            _obs(ObservationState.PRESENT, "info@firma"), stamp
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.ORG_EMAIL_FORMAT)

    def test_unreadable_is_review(self):
        result = email_contact.evaluate_org_email(_obs(ObservationState.UNREADABLE))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.FIELD_UNREADABLE)


class SupervisorEmailTest(unittest.TestCase):
    def test_present_valid_passes(self):
        result = email_contact.evaluate_supervisor_email(
            _obs(ObservationState.PRESENT, "yetkili@firma.test")
        )
        self.assertEqual(result.decision, Decision.PASS)
        self.assertEqual(result.rule_code, "BR-EK1-017")

    def test_blank_with_legible_stamp_passes_via_exception(self):
        stamp = StampContactEvidence(state=StampContactState.LEGIBLE)
        result = email_contact.evaluate_supervisor_email(_obs(ObservationState.MISSING), stamp)
        self.assertEqual(result.decision, Decision.PASS)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_EMAIL_STAMP_EXCEPTION)


if __name__ == "__main__":
    unittest.main()
