"""Pure-Python BM25 retriever (ADR-0007: no embedding model dependency).

BM25 is the classic keyword ranking function: a chunk scores higher when it contains
rare query terms often, relative to its length. On a small corpus it is enough to
build and test the retrieval + citation skeleton without waiting for a model (Q-07).

Two guards keep it honest on a small, repetitive official corpus: the label (which names
the document) is indexed too, so "sicil fişi" finds the sicil form; and a hit must cover
enough of the question, weighted by term rarity (idf). A question whose rare words are
absent from the corpus ("doğrulama kodu") is refused instead of answered with an
unrelated passage that merely shares a common word ("belge").
"""

from __future__ import annotations

import math
from collections import Counter
from collections.abc import Sequence

from app.modules.assistant.application.models import Chunk, RetrievedChunk
from app.modules.assistant.application.text import tokenize


class Bm25Retriever:
    """Ranks chunks for a question; weak or non-overlapping matches are dropped."""

    def __init__(
        self,
        chunks: Sequence[Chunk],
        *,
        min_score: float = 1.0,
        min_coverage: float = 0.5,
        k1: float = 1.5,
        b: float = 0.75,
    ) -> None:
        self._chunks = tuple(chunks)
        self._min_score = min_score
        self._min_coverage = min_coverage
        self._k1 = k1
        self._b = b
        self._term_counts = [
            Counter(tokenize(f"{c.label} {c.title} {c.text}")) for c in self._chunks
        ]
        self._lengths = [sum(counts.values()) for counts in self._term_counts]
        total = sum(self._lengths)
        self._avg_length = total / len(self._chunks) if self._chunks and total else 1.0
        document_frequency: Counter[str] = Counter()
        for counts in self._term_counts:
            document_frequency.update(counts.keys())
        n = len(self._chunks)
        # A term absent from the whole corpus is the rarest possible: df = 0.
        self._unseen_idf = math.log(1 + (n + 0.5) / 0.5)
        self._idf = {
            term: math.log(1 + (n - df + 0.5) / (df + 0.5))
            for term, df in document_frequency.items()
        }

    def search(self, query: str, limit: int) -> tuple[RetrievedChunk, ...]:
        """Return up to ``limit`` chunks, best first; ties are ordered by ``chunk_id``."""
        terms = set(tokenize(query))
        weight = {term: self._idf.get(term, self._unseen_idf) for term in terms}
        total_weight = sum(weight.values())
        scored: list[RetrievedChunk] = []
        for chunk, counts, length in zip(
            self._chunks, self._term_counts, self._lengths, strict=True
        ):
            matched = [term for term in terms if term in counts]
            if not matched:
                continue
            score = sum(self._term_score(term, counts[term], length) for term in matched)
            coverage = sum(weight[term] for term in matched) / total_weight
            if score >= self._min_score and coverage >= self._min_coverage:
                scored.append(RetrievedChunk(chunk, score))
        scored.sort(key=lambda hit: (-hit.score, hit.chunk.chunk_id))
        return tuple(scored[: max(limit, 0)])

    def _term_score(self, term: str, frequency: int, length: int) -> float:
        norm = 1 - self._b + self._b * length / self._avg_length
        return self._idf[term] * frequency * (self._k1 + 1) / (frequency + self._k1 * norm)
