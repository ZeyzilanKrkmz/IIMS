"""Tests for M21 (upload deadline). Fixture RE-T021, docs/07 section 8.2."""

import datetime
import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
    PinnedContext,
)
from app.modules.intelligence.rules.validators.ek1 import upload_deadline

_D = datetime.date


def _approval(state, value=None):
    return FieldObservation(field_key="student.approval_date", state=state, normalized_value=value)


def _start(state, value=None):
    return FieldObservation(field_key="internship.start_date", state=state, normalized_value=value)


def _ctx(uploaded):
    return PinnedContext(evaluation_year=2026, uploaded_date=uploaded)


class UploadDeadlineTest(unittest.TestCase):
    def test_exactly_20_days_notice_passes(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "14.07.2026"),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(_D(2026, 7, 14)),
        )
        self.assertEqual(result.decision, Decision.PASS)

    def test_19_days_notice_fails(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "14.07.2026"),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(_D(2026, 7, 15)),
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.UPLOAD_TOO_LATE)

    def test_approval_after_upload_fails(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "20.07.2026"),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(_D(2026, 7, 14)),
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.APPROVAL_AFTER_UPLOAD)

    def test_approval_missing_fails(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.MISSING),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(_D(2026, 7, 14)),
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.APPROVAL_DATE_MISSING)

    def test_approval_invalid_fails(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "31.02.2026"),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(_D(2026, 7, 14)),
        )
        self.assertEqual(result.decision, Decision.FAIL)
        self.assertEqual(result.reason_code, reasons.APPROVAL_DATE_INVALID)

    def test_missing_start_is_review(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "14.07.2026"),
            _start(ObservationState.MISSING),
            _ctx(_D(2026, 7, 14)),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)
        self.assertEqual(result.reason_code, reasons.DEPENDENCY_UNRESOLVED)

    def test_missing_upload_date_is_review(self):
        result = upload_deadline.evaluate(
            _approval(ObservationState.PRESENT, "14.07.2026"),
            _start(ObservationState.PRESENT, "03.08.2026"),
            _ctx(None),
        )
        self.assertEqual(result.disposition, Disposition.NEEDS_REVIEW)


if __name__ == "__main__":
    unittest.main()
