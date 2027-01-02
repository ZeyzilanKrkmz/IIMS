"""Ports the assistant depends on (docs/03 section 4: dependency inversion).

``Retriever`` and ``LanguageModel`` are structural interfaces only, so the BM25
retriever and the MOCK generator can later be replaced by a real local model
(Q-07) without changing the service or its callers.
"""

from __future__ import annotations

from typing import Protocol

from .models import Generation, RetrievedChunk


class Retriever(Protocol):
    """Finds the corpus passages most relevant to a question."""

    def search(self, query: str, limit: int) -> tuple[RetrievedChunk, ...]: ...


class LanguageModel(Protocol):
    """Produces an answer text from retrieved passages only."""

    name: str

    def generate(self, question: str, passages: tuple[RetrievedChunk, ...]) -> Generation: ...
