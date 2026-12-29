"""Direct unit tests for the normalization helpers (docs/07 section 6)."""

import unittest

from app.modules.intelligence.rules.normalization import contact, names, student_no


class StudentNoNormTest(unittest.TestCase):
    def test_well_formed(self):
        self.assertTrue(student_no.is_well_formed("202613709001"))

    def test_rejects_wrong_fixed_block(self):
        self.assertFalse(student_no.is_well_formed("202612345001"))

    def test_rejects_wrong_length(self):
        self.assertFalse(student_no.is_well_formed("2026137090012"))

    def test_entry_year_preserves_leading_digits(self):
        self.assertEqual(student_no.entry_year("201513709001"), 2015)

    def test_entry_year_requires_well_formed(self):
        with self.assertRaises(ValueError):
            student_no.entry_year("bad")


class NameNormTest(unittest.TestCase):
    def test_letters_and_spaces_true(self):
        self.assertTrue(names.is_letters_and_spaces("Ayşe Yılmaz"))

    def test_letters_and_spaces_false_on_digit(self):
        self.assertFalse(names.is_letters_and_spaces("Ayse1"))

    def test_valid_full_name(self):
        self.assertTrue(names.is_valid_full_name("Mehmet Ali"))

    def test_invalid_single_token(self):
        self.assertFalse(names.is_valid_full_name("Mehmet"))


class EmailNormTest(unittest.TestCase):
    def test_valid(self):
        self.assertEqual(contact.normalize_email("  demo@example.test  "), "demo@example.test")

    def test_rejects_two_at(self):
        self.assertIsNone(contact.normalize_email("a@b@c.test"))

    def test_rejects_no_dot_in_domain(self):
        self.assertIsNone(contact.normalize_email("a@localhost"))

    def test_rejects_internal_space(self):
        self.assertIsNone(contact.normalize_email("a b@c.test"))

    def test_rejects_empty_local(self):
        self.assertIsNone(contact.normalize_email("@c.test"))


class PhoneNormTest(unittest.TestCase):
    def test_plain_ten_digits(self):
        self.assertEqual(contact.normalize_phone_core("5321234567"), "5321234567")

    def test_strip_zero_trunk(self):
        self.assertEqual(contact.normalize_phone_core("05321234567"), "5321234567")

    def test_strip_ninety_trunk(self):
        self.assertEqual(contact.normalize_phone_core("905321234567"), "5321234567")

    def test_strip_plus_ninety_trunk(self):
        self.assertEqual(contact.normalize_phone_core("+905321234567"), "5321234567")

    def test_ambiguous_returns_none(self):
        self.assertIsNone(contact.normalize_phone_core("12345"))

    def test_non_ascii_digits_none(self):
        self.assertIsNone(contact.normalize_phone_core("\u0665" * 10))

    def test_mobile_requires_five_prefix(self):
        self.assertEqual(contact.normalize_mobile("5321234567"), "5321234567")
        self.assertIsNone(contact.normalize_mobile("2121234567"))


if __name__ == "__main__":
    unittest.main()
