"""BR-EK1-012 (M12) tests. Expected outcomes independent of code."""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import date_order


def _d(value=None, state=ObservationState.PRESENT, key="date") -> FieldObservation:
    return FieldObservation(field_key=key, state=state, normalized_value=value)


class DateOrderTest(unittest.TestCase):
    def _assert(self, candidate, disposition, decision, reason):
        self.assertEqual(candidate.disposition, disposition)
        self.assertEqual(candidate.decision, decision)
        self.assertEqual(candidate.reason_code, reason)
        self.assertEqual(candidate.rule_code, "BR-EK1-012")

    def test_valid_order_pass(self):
        self._assert(
            date_order.evaluate(_d("03.08.2026"), _d("28.08.2026")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_turkish_month_names_pass(self):
        self._assert(
            date_order.evaluate(_d("3 Ağustos 2026"), _d("28 Ağustos 2026")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_slash_and_dash_separators_pass(self):
        self._assert(
            date_order.evaluate(_d("03/08/2026"), _d("28-08-2026")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_leap_day_valid_pass(self):
        self._assert(
            date_order.evaluate(_d("29.02.2024"), _d("01.03.2024")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_same_day_fails_order(self):
        self._assert(
            date_order.evaluate(_d("03.08.2026"), _d("03.08.2026")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_ORDER,
        )

    def test_reversed_fails_order(self):
        self._assert(
            date_order.evaluate(_d("28.08.2026"), _d("03.08.2026")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_ORDER,
        )

    def test_impossible_day_fails_invalid(self):
        self._assert(
            date_order.evaluate(_d("31.02.2026"), _d("28.08.2026")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_INVALID,
        )

    def test_non_leap_feb29_fails_invalid(self):
        self._assert(
            date_order.evaluate(_d("29.02.2026"), _d("01.03.2026")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_INVALID,
        )

    def test_missing_fails(self):
        self._assert(
            date_order.evaluate(_d(state=ObservationState.MISSING), _d("28.08.2026")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_MISSING,
        )

    def test_unreadable_review(self):
        self._assert(
            date_order.evaluate(_d(state=ObservationState.UNREADABLE), _d("28.08.2026")),
            Disposition.NEEDS_REVIEW,
            None,
            reasons.FIELD_UNREADABLE,
        )

    def test_invalid_beats_unknown(self):
        # Start explicitly invalid while end unreadable -> FAIL, not review.
        self._assert(
            date_order.evaluate(_d("31.02.2026"), _d(state=ObservationState.UNREADABLE)),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.INTERNSHIP_DATE_INVALID,
        )

    def test_conflict_review(self):
        self._assert(
            date_order.evaluate(_d("03.08.2026"), _d(state=ObservationState.CONFLICT)),
            Disposition.NEEDS_REVIEW,
            None,
            reasons.FIELD_CONFLICT,
        )


if __name__ == "__main__":
    unittest.main()
