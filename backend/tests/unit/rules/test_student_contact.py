"""BR-EK1-004 (M4) tests. Expected outcomes written independently of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import student_contact

VALID_EMAIL = "demo@example.test"
VALID_MOBILE = "5321234567"


def _email(value=None, state=ObservationState.PRESENT) -> FieldObservation:
    return FieldObservation(field_key="student.email", state=state, normalized_value=value)


def _mobile(value=None, state=ObservationState.PRESENT) -> FieldObservation:
    return FieldObservation(field_key="student.mobile", state=state, normalized_value=value)


class StudentContactTest(unittest.TestCase):
    def _assert(self, candidate, disposition, decision, reason):
        self.assertEqual(candidate.disposition, disposition)
        self.assertEqual(candidate.decision, decision)
        self.assertEqual(candidate.reason_code, reason)
        self.assertEqual(candidate.rule_code, "BR-EK1-004")

    def test_both_valid_pass(self):
        c = student_contact.evaluate(_email(VALID_EMAIL), _mobile(VALID_MOBILE))
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_mobile_missing_fails(self):
        c = student_contact.evaluate(_email(VALID_EMAIL), _mobile(state=ObservationState.MISSING))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_MOBILE_MISSING)

    def test_landline_as_mobile_fails_format(self):
        c = student_contact.evaluate(_email(VALID_EMAIL), _mobile("2121234567"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_MOBILE_FORMAT)

    def test_service_number_444_as_mobile_fails_format(self):
        c = student_contact.evaluate(_email(VALID_EMAIL), _mobile("4441234"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_MOBILE_FORMAT)

    def test_double_at_email_fails_format(self):
        c = student_contact.evaluate(_email("a@b@example.test"), _mobile(VALID_MOBILE))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_EMAIL_FORMAT)

    def test_internal_whitespace_email_fails_format(self):
        c = student_contact.evaluate(_email("de mo@example.test"), _mobile(VALID_MOBILE))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_EMAIL_FORMAT)

    def test_email_missing_fails(self):
        c = student_contact.evaluate(_email(state=ObservationState.MISSING), _mobile(VALID_MOBILE))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_EMAIL_MISSING)

    def test_both_missing_email_priority(self):
        c = student_contact.evaluate(
            _email(state=ObservationState.MISSING),
            _mobile(state=ObservationState.MISSING),
        )
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_EMAIL_MISSING)

    def test_email_unreadable_review(self):
        c = student_contact.evaluate(
            _email(state=ObservationState.UNREADABLE), _mobile(VALID_MOBILE)
        )
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_UNREADABLE)

    def test_mobile_conflict_review(self):
        c = student_contact.evaluate(_email(VALID_EMAIL), _mobile(state=ObservationState.CONFLICT))
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_CONFLICT)

    def test_proven_false_beats_unknown(self):
        # E-mail format FALSE while mobile UNREADABLE -> AND gives FAIL, not review.
        c = student_contact.evaluate(
            _email("a@b@c.test"), _mobile(state=ObservationState.UNREADABLE)
        )
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_EMAIL_FORMAT)

    def test_mobile_trunk_prefix_forms_pass(self):
        for value in ("05321234567", "+905321234567", "0 532 123 45 67"):
            with self.subTest(value=value):
                c = student_contact.evaluate(_email(VALID_EMAIL), _mobile(value))
                self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_no_stamp_exception_for_student(self):
        # A blank student field is a plain FAIL; there is no stamp rescue for M4.
        c = student_contact.evaluate(_email(state=ObservationState.MISSING), _mobile(VALID_MOBILE))
        self.assertEqual(c.decision, Decision.FAIL)


if __name__ == "__main__":
    unittest.main()
