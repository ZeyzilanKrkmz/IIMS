"""Tests for M26 (workday eligibility). Fixture RE-T026, docs/07 section 8.3."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.calendars.snapshot import S1_CALENDAR
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import workday_eligibility


def _obs(field_key, state, value=None):
    return FieldObservation(field_key=field_key, state=state, normalized_value=value)


def _declared(value, state=ObservationState.PRESENT):
    return _obs("internship.declared_days", state, value)


def _start(value, state=ObservationState.PRESENT):
    return _obs("internship.start_date", state, value)


def _end(value, state=ObservationState.PRESENT):
    return _obs("internship.end_date", state, value)


def _sat(value, state=ObservationState.PRESENT):
    return _obs("internship.saturday", state, value)


def _run(declared, start, end, sat):
    return workday_eligibility.evaluate(declared, start, end, sat, S1_CALENDAR)


class WorkdayEligibilityTest(unittest.TestCase):
    def test_valid_20_day_internship_passes(self):
        result = _run(_declared("20"), _start("03.08.2026"), _end("28.08.2026"), _sat("H"))
        self.assertEqual(result.decision, Decision.PASS)

    def test_25_workdays_fails(self):
        result = _run(_declared("20"), _start("20.07.2026"), _end("21.08.2026"), _sat("H"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.WORKDAYS_NOT_20)

    def test_declared_not_20_is_independent_fail(self):
        result = _run(_declared("19"), _start("03.08.2026"), _end("28.08.2026"), _sat("H"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.DECLARED_DAYS_INVALID)

    def test_end_after_window_fails(self):
        result = _run(_declared("20"), _start("21.09.2026"), _end("13.10.2026"), _sat("H"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.OUTSIDE_ACADEMIC_WINDOW)

    def test_start_before_window_fails(self):
        result = _run(_declared("20"), _start("01.07.2026"), _end("20.07.2026"), _sat("H"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.OUTSIDE_ACADEMIC_WINDOW)

    def test_2027_upper_bound_unknown_is_review(self):
        result = _run(_declared("20"), _start("03.08.2027"), _end("28.08.2027"), _sat("H"))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.CALENDAR_UNKNOWN)

    def test_missing_saturday_flag_is_review(self):
        result = _run(
            _declared("20"),
            _start("03.08.2026"),
            _end("28.08.2026"),
            _sat(None, state=ObservationState.MISSING),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.DEPENDENCY_UNRESOLVED)

    def test_unknown_declared_but_otherwise_valid_is_review(self):
        result = _run(
            _declared(None, state=ObservationState.MISSING),
            _start("03.08.2026"),
            _end("28.08.2026"),
            _sat("H"),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)

    def test_missing_start_is_review(self):
        result = _run(
            _declared("20"),
            _start(None, state=ObservationState.MISSING),
            _end("28.08.2026"),
            _sat("H"),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.DEPENDENCY_UNRESOLVED)


if __name__ == "__main__":
    unittest.main()
