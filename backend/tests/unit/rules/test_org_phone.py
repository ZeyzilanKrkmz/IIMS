"""Tests for M7 (company phone). Fixtures RE-T007 and OR semantics RE-X09."""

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
from app.modules.intelligence.rules.validators.ek1 import org_phone


def _obs(state, value=None):
    return FieldObservation(field_key="org.phone", state=state, normalized_value=value)


class OrgPhoneTest(unittest.TestCase):
    def test_single_valid_generic_passes(self):
        result = org_phone.evaluate_org_phone([_obs(ObservationState.PRESENT, "0266 123 45 67")])
        self.assertEqual(result.decision, Decision.PASS)

    def test_444_service_number_passes(self):
        result = org_phone.evaluate_org_phone([_obs(ObservationState.PRESENT, "444 12 34")])
        self.assertEqual(result.decision, Decision.PASS)

    def test_single_invalid_fails_format(self):
        result = org_phone.evaluate_org_phone([_obs(ObservationState.PRESENT, "123")])
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.ORG_PHONE_FORMAT)

    def test_mixed_valid_and_invalid_passes_via_or(self):
        result = org_phone.evaluate_org_phone(
            [
                _obs(ObservationState.PRESENT, "123"),
                _obs(ObservationState.PRESENT, "444 12 34"),
            ]
        )
        self.assertEqual(result.decision, Decision.PASS)

    def test_invalid_plus_ambiguous_is_review(self):
        result = org_phone.evaluate_org_phone(
            [
                _obs(ObservationState.PRESENT, "123"),
                _obs(ObservationState.UNREADABLE),
            ]
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)

    def test_blank_with_legible_stamp_passes_via_exception(self):
        stamp = StampContactEvidence(state=StampContactState.LEGIBLE)
        result = org_phone.evaluate_org_phone([], stamp)
        self.assertEqual(result.decision, Decision.PASS)
        self.assertEqual(result.reason_code, reasons.ORG_PHONE_STAMP_EXCEPTION)

    def test_blank_with_established_absence_fails(self):
        stamp = StampContactEvidence(state=StampContactState.ABSENCE_ESTABLISHED)
        result = org_phone.evaluate_org_phone([_obs(ObservationState.MISSING)], stamp)
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.ORG_PHONE_MISSING)

    def test_blank_without_stamp_is_review(self):
        result = org_phone.evaluate_org_phone([])
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)


if __name__ == "__main__":
    unittest.main()
