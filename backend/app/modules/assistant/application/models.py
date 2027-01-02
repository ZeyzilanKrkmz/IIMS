"""Assistant domain model (ADR-0007).

Why: the honesty contract (every answer is sourced, a refusal carries no source,
the disclaimer is mandatory) is enforced HERE, in the value object, so no adapter or
caller can build an answer that breaks it.
"""

from __future__ import annotations

from dataclasses import dataclass
from enum import StrEnum


@dataclass(frozen=True)
class Chunk:
    """One citable passage of the authoritative corpus."""

    chunk_id: str
    label: str
    title: str
    text: str


@dataclass(frozen=True)
class Corpus:
    """A named, immutable collection of chunks."""

    name: str
    chunks: tuple[Chunk, ...]


@dataclass(frozen=True)
class RetrievedChunk:
    """A chunk together with its retrieval score."""

    chunk: Chunk
    score: float


@dataclass(frozen=True)
class Generation:
    """Generator output plus the chunk ids it actually used (for citation)."""

    text: str
    used_chunk_ids: tuple[str, ...]


@dataclass(frozen=True)
class Source:
    """A citation shown next to an answer."""

    chunk_id: str
    label: str


class RefusalReason(StrEnum):
    """Why the assistant declined to answer."""

    NO_SOURCE = "NO_SOURCE"
    OUT_OF_SCOPE = "OUT_OF_SCOPE"


@dataclass(frozen=True)
class Answer:
    """The assistant's reply. Invariants are checked on construction."""

    text: str
    sources: tuple[Source, ...]
    refusal: RefusalReason | None
    disclaimer: str
    generator: str
    corpus: str

    def __post_init__(self) -> None:
        if self.refusal is None and not self.sources:
            raise ValueError("an answer without a source is not allowed")
        if self.refusal is not None and self.sources:
            raise ValueError("a refusal must not carry sources")
        if not self.disclaimer.strip():
            raise ValueError("the disclaimer is mandatory")
