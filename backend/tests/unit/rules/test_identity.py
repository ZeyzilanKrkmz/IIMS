"""BR-EK1-003 (M3) tests. Checksum fixtures derived by hand, independent of code.

Valid non-99 core 12345678950: odd-sum(1,3,5,7,9)=25, even-sum(2,4,6,8)=20,
10th=(7*25-20)%10=5, 11th=(sum first ten=50)%10=0.
Valid 99 core 99000000110: odd-sum(9,0,0,0,1)=10, even-sum(9,0,0,0)=9,
10th=(7*10-9)%10=1, 11th=(sum first ten=20)%10=0.
"""

import unittest

from app.modules.intelligence.rules import reasons
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
)
from app.modules.intelligence.rules.validators.ek1 import identity

VALID_CORE = "12345678950"
VALID_FOREIGN_CORE = "99000000110"


def _id(value=None, state=ObservationState.PRESENT) -> FieldObservation:
    return FieldObservation(
        field_key="student.identity_number", state=state, normalized_value=value
    )


def _nat(value=None, state=ObservationState.PRESENT) -> FieldObservation:
    return FieldObservation(field_key="student.nationality", state=state, normalized_value=value)


class IdentityTest(unittest.TestCase):
    def _assert(self, candidate, disposition, decision, reason):
        self.assertEqual(candidate.disposition, disposition)
        self.assertEqual(candidate.decision, decision)
        self.assertEqual(candidate.reason_code, reason)
        self.assertEqual(candidate.rule_code, "BR-EK1-003")

    def test_valid_core_pass(self):
        self._assert(
            identity.evaluate(_id(VALID_CORE)),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_valid_foreign_with_nationality_pass(self):
        self._assert(
            identity.evaluate(_id(VALID_FOREIGN_CORE), _nat("Alman")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_foreign_missing_nationality_fails(self):
        self._assert(
            identity.evaluate(_id(VALID_FOREIGN_CORE), _nat(state=ObservationState.MISSING)),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.NATIONALITY_REQUIRED,
        )

    def test_foreign_no_nationality_arg_fails(self):
        self._assert(
            identity.evaluate(_id(VALID_FOREIGN_CORE)),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.NATIONALITY_REQUIRED,
        )

    def test_foreign_nationality_unreadable_review(self):
        self._assert(
            identity.evaluate(_id(VALID_FOREIGN_CORE), _nat(state=ObservationState.UNREADABLE)),
            Disposition.NEEDS_REVIEW,
            None,
            reasons.FIELD_UNREADABLE,
        )

    def test_checksum_altered_fails(self):
        self._assert(
            identity.evaluate(_id("12345678951")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.ID_CHECKSUM,
        )

    def test_leading_zero_fails_format(self):
        self._assert(
            identity.evaluate(_id("01234567890")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.ID_FORMAT,
        )

    def test_wrong_length_fails_format(self):
        self._assert(
            identity.evaluate(_id("1234567895")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.ID_FORMAT,
        )

    def test_tolerated_tc_suffix_pass(self):
        self._assert(
            identity.evaluate(_id(VALID_CORE + " / T.C.")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_tolerated_turk_suffix_pass(self):
        self._assert(
            identity.evaluate(_id(VALID_CORE + " Türk")),
            Disposition.DECIDED,
            Decision.PASS,
            reasons.RULE_SATISFIED,
        )

    def test_arbitrary_punctuation_not_cleaned_fails(self):
        # A stray dot that is not an allowlisted nationality suffix stays invalid.
        self._assert(
            identity.evaluate(_id("1234567895.0")),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.ID_FORMAT,
        )

    def test_missing_fails(self):
        self._assert(
            identity.evaluate(_id(state=ObservationState.MISSING)),
            Disposition.DECIDED,
            Decision.FAIL,
            reasons.ID_MISSING,
        )

    def test_unreadable_review(self):
        self._assert(
            identity.evaluate(_id(state=ObservationState.UNREADABLE)),
            Disposition.NEEDS_REVIEW,
            None,
            reasons.FIELD_UNREADABLE,
        )

    def test_conflict_review(self):
        self._assert(
            identity.evaluate(_id(state=ObservationState.CONFLICT)),
            Disposition.NEEDS_REVIEW,
            None,
            reasons.FIELD_CONFLICT,
        )


if __name__ == "__main__":
    unittest.main()
