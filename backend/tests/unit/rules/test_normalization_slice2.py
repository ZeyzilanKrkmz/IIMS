"""Direct tests for slice-2 normalization helpers (flags, dates, identity)."""

import datetime
import unittest

from app.modules.intelligence.rules.normalization import dates, flags, identity


class FlagNormTest(unittest.TestCase):
    def test_yes_tokens(self):
        self.assertEqual(flags.parse_eh("E"), flags.YES)
        self.assertEqual(flags.parse_eh("Evet"), flags.YES)

    def test_no_tokens(self):
        self.assertEqual(flags.parse_eh("H"), flags.NO)
        self.assertEqual(flags.parse_eh("Hayır"), flags.NO)

    def test_trims_outer_whitespace(self):
        self.assertEqual(flags.parse_eh("  E  "), flags.YES)

    def test_lowercase_none(self):
        self.assertIsNone(flags.parse_eh("evet"))

    def test_empty_none(self):
        self.assertIsNone(flags.parse_eh(""))


class DateNormTest(unittest.TestCase):
    def test_dotted(self):
        self.assertEqual(dates.parse_date("03.08.2026"), datetime.date(2026, 8, 3))

    def test_named_month(self):
        self.assertEqual(dates.parse_date("3 Ağustos 2026"), datetime.date(2026, 8, 3))

    def test_leap_valid(self):
        self.assertEqual(dates.parse_date("29.02.2024"), datetime.date(2024, 2, 29))

    def test_impossible_none(self):
        self.assertIsNone(dates.parse_date("31.02.2026"))

    def test_non_leap_feb29_none(self):
        self.assertIsNone(dates.parse_date("29.02.2026"))

    def test_two_digit_year_none(self):
        self.assertIsNone(dates.parse_date("03.08.26"))

    def test_garbage_none(self):
        self.assertIsNone(dates.parse_date("bir ağustos"))


class IdentityNormTest(unittest.TestCase):
    def test_valid_checksum(self):
        self.assertTrue(identity.checksum_valid("12345678950"))

    def test_valid_foreign_checksum(self):
        self.assertTrue(identity.checksum_valid("99000000110"))

    def test_altered_checksum(self):
        self.assertFalse(identity.checksum_valid("12345678951"))

    def test_leading_zero_not_well_formed(self):
        self.assertFalse(identity.is_well_formed("01234567890"))

    def test_parse_core_strips_tc_suffix(self):
        self.assertEqual(identity.parse_core("12345678950 / T.C."), "12345678950")

    def test_parse_core_strips_turk_suffix(self):
        self.assertEqual(identity.parse_core("12345678950 Türk"), "12345678950")

    def test_parse_core_keeps_plain_digits(self):
        self.assertEqual(identity.parse_core("12345678950"), "12345678950")

    def test_foreigner_prefix(self):
        self.assertTrue(identity.starts_with_foreigner_prefix("99000000110"))
        self.assertFalse(identity.starts_with_foreigner_prefix("12345678950"))


if __name__ == "__main__":
    unittest.main()
