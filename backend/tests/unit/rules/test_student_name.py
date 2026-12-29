"""BR-EK1-002 (M2) tests. Expected outcomes written independently of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import student_name


def _present(value: str) -> FieldObservation:
    return FieldObservation(
        field_key="student.full_name",
        state=ObservationState.PRESENT,
        normalized_value=value,
    )


def _state(state: ObservationState) -> FieldObservation:
    return FieldObservation(field_key="student.full_name", state=state)


class StudentNameTest(unittest.TestCase):
    def _assert(self, candidate, disposition, decision, reason):
        self.assertEqual(candidate.disposition, disposition)
        self.assertEqual(candidate.decision, decision)
        self.assertEqual(candidate.reason_code, reason)
        self.assertEqual(candidate.rule_code, "BR-EK1-002")

    def test_valid_two_words_turkish(self):
        c = student_name.evaluate(_present("Ayşe Yılmaz"))
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_valid_three_words(self):
        c = student_name.evaluate(_present("Mehmet Ali Kaya"))
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_full_turkish_accents(self):
        c = student_name.evaluate(_present("İlayda Çöğür"))
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_dotted_single_letter_fails_for_m2(self):
        # M2 does not accept the dotted abbreviation that M15 allows.
        c = student_name.evaluate(_present("A. Yılmaz"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_FORMAT)

    def test_digit_in_name_fails(self):
        c = student_name.evaluate(_present("Ayşe2 Yılmaz"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_FORMAT)

    def test_single_word_fails(self):
        c = student_name.evaluate(_present("Ayşe"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_FORMAT)

    def test_single_letter_word_fails(self):
        c = student_name.evaluate(_present("A Yılmaz"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_FORMAT)

    def test_punctuation_fails(self):
        c = student_name.evaluate(_present("Ayşe, Yılmaz"))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_FORMAT)

    def test_surrounding_whitespace_ok(self):
        c = student_name.evaluate(_present("  Ayşe   Yılmaz  "))
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_missing_fails(self):
        c = student_name.evaluate(_state(ObservationState.MISSING))
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NAME_MISSING)

    def test_unreadable_review(self):
        c = student_name.evaluate(_state(ObservationState.UNREADABLE))
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_UNREADABLE)

    def test_conflict_review(self):
        c = student_name.evaluate(_state(ObservationState.CONFLICT))
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_CONFLICT)


if __name__ == "__main__":
    unittest.main()
