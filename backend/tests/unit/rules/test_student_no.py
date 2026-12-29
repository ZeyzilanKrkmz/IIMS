"""BR-EK1-001 (M1) tests. Expected outcomes are written independently of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
    PinnedContext,
)
from app.modules.intelligence.rules.validators.ek1 import student_no


def _present(value: str) -> FieldObservation:
    return FieldObservation(
        field_key="student.number",
        state=ObservationState.PRESENT,
        normalized_value=value,
    )


def _state(state: ObservationState) -> FieldObservation:
    return FieldObservation(field_key="student.number", state=state)


EVAL_2026 = PinnedContext(evaluation_year=2026)


class StudentNoTest(unittest.TestCase):
    def _assert(self, candidate, disposition, decision, reason):
        self.assertEqual(candidate.disposition, disposition)
        self.assertEqual(candidate.decision, decision)
        self.assertEqual(candidate.reason_code, reason)
        self.assertEqual(candidate.mode, "K")
        self.assertEqual(candidate.rule_code, "BR-EK1-001")

    def test_valid_example(self):
        c = student_no.evaluate(_present("202613709001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_lower_year_boundary_2015(self):
        c = student_no.evaluate(_present("201513709001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_evaluation_year_boundary(self):
        # Entry year equal to the evaluation year is inclusive -> PASS.
        c = student_no.evaluate(_present("202613709045"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.PASS, reasons.RULE_SATISFIED)

    def test_before_2015_fails_year(self):
        c = student_no.evaluate(_present("201413709001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_YEAR)

    def test_future_year_fails_year(self):
        c = student_no.evaluate(_present("202713709001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_YEAR)

    def test_wrong_length_11_digits_fails_format(self):
        c = student_no.evaluate(_present("20261370900"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_FORMAT)

    def test_wrong_fixed_section_fails_format(self):
        c = student_no.evaluate(_present("202612345001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_FORMAT)

    def test_non_ascii_digits_fail_format(self):
        # Leading Arabic-Indic digit must not satisfy the ASCII pattern.
        c = student_no.evaluate(_present("\u0662" + "02613709001"), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_FORMAT)

    def test_missing_fails(self):
        c = student_no.evaluate(_state(ObservationState.MISSING), EVAL_2026)
        self._assert(c, Disposition.DECIDED, Decision.FAIL, reasons.STUDENT_NO_MISSING)

    def test_unreadable_review(self):
        c = student_no.evaluate(_state(ObservationState.UNREADABLE), EVAL_2026)
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_UNREADABLE)

    def test_conflict_review(self):
        c = student_no.evaluate(_state(ObservationState.CONFLICT), EVAL_2026)
        self._assert(c, Disposition.NEEDS_REVIEW, None, reasons.FIELD_CONFLICT)

    def test_evaluation_year_comes_from_context(self):
        # Same number, different context year flips the year decision.
        number = _present("202513709001")
        self.assertEqual(student_no.evaluate(number, PinnedContext(2025)).decision, Decision.PASS)
        self.assertEqual(student_no.evaluate(number, PinnedContext(2024)).decision, Decision.FAIL)


if __name__ == "__main__":
    unittest.main()
