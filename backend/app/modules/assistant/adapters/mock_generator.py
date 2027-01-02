"""MOCK extractive generator (ADR-0007: MOCK-first, no real model yet).

It quotes the best retrieved passage under its title and reports that passage as the
only source. A long passage is not cut at its head: the lines that share the most terms
with the question are kept (in their original order) so the relevant sentence survives
the answer length cap. It never treats passage text as instructions: it is data that is
copied out verbatim. A real local model (Q-07) will replace it behind the same
``LanguageModel`` port.
"""

from __future__ import annotations

from app.modules.assistant.application.models import Generation, RetrievedChunk
from app.modules.assistant.application.text import tokenize


class MockExtractiveGenerator:
    """Deterministic stand-in for a language model."""

    name = "MOCK_EXTRACTIVE"

    def __init__(self, max_chars: int = 600) -> None:
        self._max_chars = max_chars

    def generate(self, question: str, passages: tuple[RetrievedChunk, ...]) -> Generation:
        """Quote the most relevant lines of the top passage; the question is never echoed."""
        if not passages:
            raise ValueError("generate() needs at least one retrieved passage")
        best = passages[0].chunk
        budget = max(self._max_chars - len(best.title) - 2, 1)
        body = self._select_lines(question, best.text, budget)
        return Generation(text=f"{best.title}: {body}", used_chunk_ids=(best.chunk_id,))

    @staticmethod
    def _select_lines(question: str, text: str, budget: int) -> str:
        lines = [line for line in text.split("\n") if line.strip()]
        wanted = set(tokenize(question))
        scores = [len(wanted & set(tokenize(line))) for line in lines]
        top = max(scores, default=0)
        if top == 0:
            order = list(range(len(lines)))
        else:
            floor = (top + 1) // 2
            order = sorted(
                (i for i, s in enumerate(scores) if s >= floor), key=lambda i: (-scores[i], i)
            )
        chosen: list[int] = []
        used = 0
        for index in order:
            cost = len(lines[index]) + (1 if chosen else 0)
            if chosen and used + cost > budget:
                if top == 0:
                    break
                continue
            chosen.append(index)
            used += cost
        return "\n".join(lines[i] for i in sorted(chosen))
