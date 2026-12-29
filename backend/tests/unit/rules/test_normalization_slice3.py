"""Unit tests for slice-3 normalizers: generic phone, extension, supervisor name."""

import unittest

from app.modules.intelligence.rules.normalization import contact, names


class GenericPhoneTest(unittest.TestCase):
    def test_landline_with_trunk_prefix(self):
        self.assertEqual(contact.normalize_generic_phone("0266 123 45 67"), "2661234567")
        self.assertEqual(contact.normalize_generic_phone("+90 212 123 45 67"), "2121234567")

    def test_mobile_is_a_valid_generic_phone(self):
        self.assertEqual(contact.normalize_generic_phone("5321234567"), "5321234567")

    def test_850_prefix_accepted(self):
        self.assertEqual(contact.normalize_generic_phone("8503401234"), "8503401234")

    def test_444_seven_digit_service_number(self):
        self.assertEqual(contact.normalize_generic_phone("444 12 34"), "4441234")

    def test_seven_digit_non_444_rejected(self):
        self.assertIsNone(contact.normalize_generic_phone("1234567"))

    def test_too_short_rejected(self):
        self.assertIsNone(contact.normalize_generic_phone("123"))
        self.assertIsNone(contact.normalize_generic_phone(""))


class ExtensionTest(unittest.TestCase):
    def test_accepted_fixture_10116(self):
        self.assertTrue(contact.looks_like_extension("10116"))

    def test_short_digits(self):
        self.assertTrue(contact.looks_like_extension("12"))

    def test_real_generic_phone_is_not_extension(self):
        self.assertFalse(contact.looks_like_extension("4441234"))
        self.assertFalse(contact.looks_like_extension("5321234567"))

    def test_non_digits_rejected(self):
        self.assertFalse(contact.looks_like_extension("abc"))

    def test_too_long_rejected(self):
        self.assertFalse(contact.looks_like_extension("1234567"))


class SupervisorNameGrammarTest(unittest.TestCase):
    def test_valid_with_titles(self):
        self.assertEqual(names.classify_supervisor_name("Doç. Dr. Hüseyin Güneş"), "VALID")

    def test_valid_dotted_single_letter(self):
        self.assertEqual(names.classify_supervisor_name("H. Alper Yılmaz"), "VALID")

    def test_valid_plain(self):
        self.assertEqual(names.classify_supervisor_name("Ahmet Yılmaz"), "VALID")

    def test_digit_is_invalid(self):
        self.assertEqual(names.classify_supervisor_name("Ahmet2 Yılmaz"), "INVALID")

    def test_title_only_is_invalid(self):
        self.assertEqual(names.classify_supervisor_name("Dr."), "INVALID")

    def test_single_name_is_invalid(self):
        self.assertEqual(names.classify_supervisor_name("Ali"), "INVALID")

    def test_unknown_title_is_review(self):
        self.assertEqual(names.classify_supervisor_name("Prof. Dr. Ali Veli"), "REVIEW")

    def test_apostrophe_name_is_review(self):
        self.assertEqual(names.classify_supervisor_name("O'Brien Smith"), "REVIEW")

    def test_empty_is_invalid(self):
        self.assertEqual(names.classify_supervisor_name(""), "INVALID")


if __name__ == "__main__":
    unittest.main()
