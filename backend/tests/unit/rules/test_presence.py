"""Non-empty field tests for M5 / M6 / M16. Expected outcomes independent of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import presence


def _obs(value=None, state=ObservationState.PRESENT, key="field") -> FieldObservation:
    return FieldObservation(field_key=key, state=state, normalized_value=value)


class PresenceTest(unittest.TestCase):
    def test_org_name_present_pass(self):
        c = presence.evaluate_org_name(_obs("ACME A.Ş."))
        self.assertEqual(c.rule_code, "BR-EK1-005")
        self.assertEqual(c.decision, Decision.PASS)

    def test_org_name_missing_fails(self):
        c = presence.evaluate_org_name(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.decision, Decision.FAIL)
        self.assertEqual(c.reason_code, reasons.ORG_NAME_MISSING)

    def test_org_field_present_pass_content_not_checked(self):
        # Content is not validated; any present value passes.
        c = presence.evaluate_org_field(_obs("yazılım geliştirme 123"))
        self.assertEqual(c.rule_code, "BR-EK1-006")
        self.assertEqual(c.decision, Decision.PASS)

    def test_org_field_missing_fails(self):
        c = presence.evaluate_org_field(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.reason_code, reasons.ORG_FIELD_MISSING)

    def test_supervisor_title_present_pass(self):
        c = presence.evaluate_supervisor_title(_obs("Daire Başkanı"))
        self.assertEqual(c.rule_code, "BR-EK1-016")
        self.assertEqual(c.decision, Decision.PASS)

    def test_supervisor_title_missing_fails(self):
        c = presence.evaluate_supervisor_title(_obs(state=ObservationState.MISSING))
        self.assertEqual(c.reason_code, reasons.SUPERVISOR_TITLE_MISSING)

    def test_unreadable_review(self):
        c = presence.evaluate_org_name(_obs(state=ObservationState.UNREADABLE))
        self.assertEqual(c.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(c.reason_code, reasons.FIELD_UNREADABLE)

    def test_conflict_review(self):
        c = presence.evaluate_org_field(_obs(state=ObservationState.CONFLICT))
        self.assertEqual(c.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(c.reason_code, reasons.FIELD_CONFLICT)


if __name__ == "__main__":
    unittest.main()
