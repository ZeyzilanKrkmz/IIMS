"""RE-X24: deterministic replay. Same input + same context -> same result."""

import unittest

from app.modules.intelligence.rules.contracts import (
    FieldObservation,
    ObservationState,
    PinnedContext,
)
from app.modules.intelligence.rules.validators.ek1 import student_contact, student_name, student_no


class DeterminismTest(unittest.TestCase):
    def test_student_no_stable(self):
        obs = FieldObservation(
            field_key="student.number",
            state=ObservationState.PRESENT,
            normalized_value="202613709001",
        )
        ctx = PinnedContext(evaluation_year=2026)
        self.assertEqual(student_no.evaluate(obs, ctx), student_no.evaluate(obs, ctx))

    def test_student_name_stable(self):
        obs = FieldObservation(
            field_key="student.full_name",
            state=ObservationState.PRESENT,
            normalized_value="Ayşe Yılmaz",
        )
        self.assertEqual(student_name.evaluate(obs), student_name.evaluate(obs))

    def test_student_contact_stable(self):
        email = FieldObservation(
            field_key="student.email",
            state=ObservationState.PRESENT,
            normalized_value="demo@example.test",
        )
        mobile = FieldObservation(
            field_key="student.mobile",
            state=ObservationState.PRESENT,
            normalized_value="5321234567",
        )
        self.assertEqual(
            student_contact.evaluate(email, mobile),
            student_contact.evaluate(email, mobile),
        )

    def test_candidate_equality_is_value_based(self):
        obs = FieldObservation(
            field_key="student.full_name",
            state=ObservationState.MISSING,
        )
        first = student_name.evaluate(obs)
        second = student_name.evaluate(obs)
        self.assertEqual(first, second)
        self.assertEqual(first.reason_code, second.reason_code)


if __name__ == "__main__":
    unittest.main()
