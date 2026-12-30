"""RE-X01: the active EK-1 rule set is exactly 25 rules (18 K / 4 V / 3 H)."""

import unittest

from app.modules.intelligence.rules.manifest import (
    ACTIVE_RULE_CODES,
    ACTIVE_RULES,
    MODE_H,
    MODE_K,
    MODE_V,
    specs_for_mode,
)


class ManifestTest(unittest.TestCase):
    def test_exactly_25_active_rules(self):
        self.assertEqual(len(ACTIVE_RULES), 25)

    def test_codes_are_unique(self):
        self.assertEqual(len(ACTIVE_RULE_CODES), 25)

    def test_mode_counts(self):
        self.assertEqual(len(specs_for_mode(MODE_K)), 18)
        self.assertEqual(len(specs_for_mode(MODE_V)), 4)
        self.assertEqual(len(specs_for_mode(MODE_H)), 3)

    def test_retired_rules_excluded(self):
        self.assertNotIn("BR-EK1-023", ACTIVE_RULE_CODES)  # M23 removed
        self.assertNotIn("BR-EK1-024", ACTIVE_RULE_CODES)  # M24 merged into M0

    def test_m0_is_a_routing_v_rule(self):
        m0 = next(spec for spec in ACTIVE_RULES if spec.rule_code == "BR-EK1-000")
        self.assertEqual(m0.mode, MODE_V)

    def test_specs_sorted_by_matter_no(self):
        matters = [spec.matter_no for spec in ACTIVE_RULES]
        self.assertEqual(matters, sorted(matters))


if __name__ == "__main__":
    unittest.main()
