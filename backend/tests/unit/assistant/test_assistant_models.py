"""Invariants of the assistant domain model (ADR-0007: no unsourced answer)."""

import unittest

from app.modules.assistant.application.models import Answer, RefusalReason, Source


def _answer(**overrides: object) -> Answer:
    base: dict[str, object] = {
        "text": "t",
        "sources": (Source("m1", "S1 v1, madde 1"),),
        "refusal": None,
        "disclaimer": "d",
        "generator": "MOCK_EXTRACTIVE",
        "corpus": "DEMO-FIXTURE",
    }
    base.update(overrides)
    return Answer(**base)  # type: ignore[arg-type]


class AnswerInvariantTest(unittest.TestCase):
    def test_answer_without_source_is_rejected(self) -> None:
        with self.assertRaises(ValueError):
            _answer(sources=(), refusal=None)

    def test_refusal_cannot_carry_sources(self) -> None:
        with self.assertRaises(ValueError):
            _answer(refusal=RefusalReason.NO_SOURCE)

    def test_empty_disclaimer_is_rejected(self) -> None:
        with self.assertRaises(ValueError):
            _answer(disclaimer="")

    def test_valid_answer_and_valid_refusal_are_created(self) -> None:
        self.assertEqual(_answer().sources[0].chunk_id, "m1")
        refusal = _answer(sources=(), refusal=RefusalReason.OUT_OF_SCOPE)
        self.assertEqual(refusal.refusal, RefusalReason.OUT_OF_SCOPE)


if __name__ == "__main__":
    unittest.main()
