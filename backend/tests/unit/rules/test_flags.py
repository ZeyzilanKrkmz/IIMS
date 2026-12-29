"""E/H flag tests for M11 / M13 / M14. Expected outcomes independent of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import flags


def _obs(value=None, state=ObservationState.PRESENT, key="flag") -> FieldObservation:
    return FieldObservation(field_key=key, state=state, normalized_value=value)


class ForeignFlagTest(unittest.TestCase):
    def test_valid_hayir_pass(self):
        c = flags.evaluate_foreign(_obs("Hayır"))
        self.assertEqual(c.rule_code, "BR-EK1-011")
        self.assertEqual(c.decision, Decision.PASS)

    def test_valid_e_pass(self):
        self.assertEqual(flags.evaluate_foreign(_obs("E")).decision, Decision.PASS)

    def test_missing_fails(self):
        c = flags.evaluate_foreign(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.decision, Decision.FAIL)
        self.assertEqual(c.reason_code, reasons.FOREIGN_FLAG_MISSING)

    def test_invalid_value_fails(self):
        c = flags.evaluate_foreign(_obs("Belki"))
        self.assertEqual(c.decision, Decision.FAIL)
        self.assertEqual(c.reason_code, reasons.FOREIGN_FLAG_INVALID)

    def test_lowercase_is_invalid_qsix(self):
        # Case-folding is Q-06; lowercase is not accepted in this slice.
        c = flags.evaluate_foreign(_obs("evet"))
        self.assertEqual(c.reason_code, reasons.FOREIGN_FLAG_INVALID)

    def test_conflict_double_mark_review(self):
        c = flags.evaluate_foreign(_obs(state=ObservationState.CONFLICT))
        self.assertEqual(c.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(c.reason_code, reasons.FIELD_CONFLICT)


class SaturdayFlagTest(unittest.TestCase):
    def test_valid_evet_pass(self):
        c = flags.evaluate_saturday(_obs("Evet"))
        self.assertEqual(c.rule_code, "BR-EK1-013")
        self.assertEqual(c.decision, Decision.PASS)

    def test_missing_fails(self):
        c = flags.evaluate_saturday(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.reason_code, reasons.SATURDAY_FLAG_MISSING)


class PaidFlagTest(unittest.TestCase):
    def test_valid_h_pass(self):
        c = flags.evaluate_paid(_obs("H"))
        self.assertEqual(c.rule_code, "BR-EK1-014")
        self.assertEqual(c.decision, Decision.PASS)

    def test_missing_fails(self):
        c = flags.evaluate_paid(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.reason_code, reasons.PAID_FLAG_MISSING)

    def test_unreadable_review(self):
        c = flags.evaluate_paid(_obs(state=ObservationState.UNREADABLE))
        self.assertEqual(c.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(c.reason_code, reasons.FIELD_UNREADABLE)


if __name__ == "__main__":
    unittest.main()
