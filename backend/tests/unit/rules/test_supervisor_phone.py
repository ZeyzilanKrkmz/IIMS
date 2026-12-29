"""Tests for M18 (supervisor phone). Fixture RE-T018."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
    StampContactEvidence,
    StampContactState,
)
from app.modules.intelligence.rules.validators.ek1 import supervisor_phone


def _sup(state, value=None):
    return FieldObservation(field_key="supervisor.phone", state=state, normalized_value=value)


def _org(state, value=None):
    return FieldObservation(field_key="org.phone", state=state, normalized_value=value)


class SupervisorPhoneTest(unittest.TestCase):
    def test_standard_phone_passes_independently(self):
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.PRESENT, "0266 123 45 67")
        )
        self.assertEqual(result.decision, Decision.PASS)

    def test_extension_with_written_org_phone_passes(self):
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.PRESENT, "10116"),
            _org(ObservationState.PRESENT, "0266 123 45 67"),
        )
        self.assertEqual(result.decision, Decision.PASS)

    def test_extension_without_org_phone_fails(self):
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.PRESENT, "10116"),
            _org(ObservationState.MISSING),
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.EXTENSION_NO_ORG_PHONE)

    def test_extension_with_no_org_observation_fails(self):
        result = supervisor_phone.evaluate_supervisor_phone(_sup(ObservationState.PRESENT, "10116"))
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.EXTENSION_NO_ORG_PHONE)

    def test_extension_with_ambiguous_org_phone_is_review(self):
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.PRESENT, "10116"),
            _org(ObservationState.UNREADABLE),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)

    def test_garbage_fails_format(self):
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.PRESENT, "abcdef")
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_PHONE_FORMAT)

    def test_blank_with_legible_stamp_passes_via_exception(self):
        stamp = StampContactEvidence(state=StampContactState.LEGIBLE)
        result = supervisor_phone.evaluate_supervisor_phone(
            _sup(ObservationState.MISSING), stamp=stamp
        )
        self.assertEqual(result.decision, Decision.PASS)
        self.assertEqual(result.reason_code, reasons.SUPERVISOR_PHONE_STAMP_EXCEPTION)

    def test_blank_without_stamp_is_review(self):
        result = supervisor_phone.evaluate_supervisor_phone(_sup(ObservationState.MISSING))
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)


if __name__ == "__main__":
    unittest.main()
