"""Unit tests for the pinned S1 calendar snapshot and workday counting.

Expected counts are the worked examples in docs/07 section 8.3.
"""

import datetime
import unittest

from app.modules.intelligence.rules.calendars.snapshot import (
    S1_CALENDAR,
    CalendarCoverageUnknown,
    DayClass,
    count_workdays,
)

_D = datetime.date


class CountWorkdaysTest(unittest.TestCase):
    def test_20_workdays_no_saturday(self):
        self.assertEqual(count_workdays(_D(2026, 8, 3), _D(2026, 8, 28), False, S1_CALENDAR), 20)

    def test_25_workdays_too_many(self):
        self.assertEqual(count_workdays(_D(2026, 7, 20), _D(2026, 8, 21), False, S1_CALENDAR), 25)

    def test_20_workdays_with_saturday(self):
        self.assertEqual(count_workdays(_D(2026, 8, 3), _D(2026, 8, 25), True, S1_CALENDAR), 20)

    def test_july_15_holiday_removed(self):
        self.assertEqual(count_workdays(_D(2026, 7, 15), _D(2026, 8, 11), False, S1_CALENDAR), 19)
        self.assertEqual(count_workdays(_D(2026, 7, 16), _D(2026, 8, 12), False, S1_CALENDAR), 20)

    def test_uncovered_year_raises(self):
        with self.assertRaises(CalendarCoverageUnknown):
            count_workdays(_D(2027, 8, 2), _D(2027, 8, 20), False, S1_CALENDAR)

    def test_span_guard_raises(self):
        with self.assertRaises(CalendarCoverageUnknown):
            count_workdays(_D(2026, 1, 1), _D(2027, 6, 1), False, S1_CALENDAR)

    def test_invalid_order_raises_value_error(self):
        with self.assertRaises(ValueError):
            count_workdays(_D(2026, 8, 28), _D(2026, 8, 3), False, S1_CALENDAR)


class ClassifyDayTest(unittest.TestCase):
    def test_full_holiday(self):
        self.assertEqual(S1_CALENDAR.classify_day(_D(2026, 7, 15)), DayClass.FULL_HOLIDAY)

    def test_working_day(self):
        self.assertEqual(S1_CALENDAR.classify_day(_D(2026, 8, 4)), DayClass.WORKING)

    def test_uncovered_year_is_unknown(self):
        self.assertEqual(S1_CALENDAR.classify_day(_D(2027, 8, 1)), DayClass.UNKNOWN)


if __name__ == "__main__":
    unittest.main()
