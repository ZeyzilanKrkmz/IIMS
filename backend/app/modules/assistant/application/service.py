"""AssistantService: the honesty contract of ADR-0007 in one place.

Order of decisions: out-of-scope check, retrieval, refusal on no source, generation,
verification that the generator cited only retrieved chunks, length cap. The
disclaimer is attached here, never by the model layer, so no adapter can omit it.
"""

from __future__ import annotations

from .models import Answer, RefusalReason, RetrievedChunk, Source
from .ports import LanguageModel, Retriever
from .scope import is_out_of_scope

DISCLAIMER = "Bu yanıt bilgilendirme amaçlıdır; resmî karar ya da komisyon görüşü değildir."
NO_SOURCE_TEXT = "Bunu resmî belgelerde bulamadım. Lütfen staj komisyonuna danışın."
OUT_OF_SCOPE_TEXT = (
    "Bu soru başvurunuza ya da belgenize özel. Asistan kişisel başvuru verisine erişmez; "
    "durumunuzu kendi ekranınızdan izleyin."
)
_ELLIPSIS = "..."


class AssistantService:
    """Answers a question from retrieved corpus passages only, or refuses."""

    def __init__(
        self,
        retriever: Retriever,
        model: LanguageModel,
        corpus_name: str,
        *,
        max_answer_chars: int = 600,
        retrieve_limit: int = 3,
    ) -> None:
        self._retriever = retriever
        self._model = model
        self._corpus_name = corpus_name
        self._max_answer_chars = max_answer_chars
        self._retrieve_limit = retrieve_limit

    def ask(self, question: str) -> Answer:
        """Return a sourced answer or a refusal; raises ``ValueError`` on a blank question."""
        cleaned = question.strip()
        if not cleaned:
            raise ValueError("question must not be blank")
        if is_out_of_scope(cleaned):
            return self._refusal(RefusalReason.OUT_OF_SCOPE, OUT_OF_SCOPE_TEXT)
        passages = self._retriever.search(cleaned, self._retrieve_limit)
        if not passages:
            return self._refusal(RefusalReason.NO_SOURCE, NO_SOURCE_TEXT)
        generation = self._model.generate(cleaned, passages)
        sources = self._sources_used(generation.used_chunk_ids, passages)
        if not sources:
            return self._refusal(RefusalReason.NO_SOURCE, NO_SOURCE_TEXT)
        return Answer(
            text=self._cap(generation.text),
            sources=sources,
            refusal=None,
            disclaimer=DISCLAIMER,
            generator=self._model.name,
            corpus=self._corpus_name,
        )

    def _refusal(self, reason: RefusalReason, text: str) -> Answer:
        return Answer(
            text=text,
            sources=(),
            refusal=reason,
            disclaimer=DISCLAIMER,
            generator=self._model.name,
            corpus=self._corpus_name,
        )

    @staticmethod
    def _sources_used(
        used_ids: tuple[str, ...], passages: tuple[RetrievedChunk, ...]
    ) -> tuple[Source, ...]:
        """Map cited ids to sources; any id that was not retrieved voids the whole citation."""
        by_id = {hit.chunk.chunk_id: hit.chunk for hit in passages}
        if not used_ids or any(chunk_id not in by_id for chunk_id in used_ids):
            return ()
        return tuple(Source(i, by_id[i].label) for i in dict.fromkeys(used_ids))

    def _cap(self, text: str) -> str:
        if len(text) <= self._max_answer_chars:
            return text
        return text[: self._max_answer_chars - len(_ELLIPSIS)].rstrip() + _ELLIPSIS
