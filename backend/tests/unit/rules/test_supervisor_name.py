"""Tests for M15 (supervisor name). Fixture RE-T015."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import supervisor_name


def _obs(state, value=None):
    return FieldObservation(field_key="supervisor.full_name", state=state, normalized_value=value)


class SupervisorNameTest(unittest.TestCase):
    def test_valid_with_titles_passes(self):
        result = supervisor_name.evaluate(_obs(ObservationState.PRESENT, "Doç. Dr. Hüseyin Güneş"))
        self.assertEqual(result.decision, Decision.PASS)

    def test_valid_dotted_single_letter_passes(self):
        result = supervisor_name.evaluate(_obs(ObservationState.PRESENT, "H. Alper Yılmaz"))
        self.assertEqual(result.decision, Decision.PASS)

    def test_digit_name_fails_format(self):
        result = supervisor_name.evaluate(_obs(ObservationState.PRESENT, "Ahmet2 Yılmaz"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_NAME_FORMAT)

    def test_title_only_fails_format(self):
        result = supervisor_name.evaluate(_obs(ObservationState.PRESENT, "Dr."))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_NAME_FORMAT)

    def test_unknown_title_is_review(self):
        result = supervisor_name.evaluate(_obs(ObservationState.PRESENT, "Prof. Dr. Ali Veli"))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.POLICY_UNCONFIRMED)

    def test_missing_fails(self):
        result = supervisor_name.evaluate(_obs(ObservationState.MISSING))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_NAME_MISSING)

    def test_unreadable_is_review(self):
        result = supervisor_name.evaluate(_obs(ObservationState.UNREADABLE))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)


if __name__ == "__main__":
    unittest.main()
