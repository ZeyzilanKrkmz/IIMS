"""BM25 retriever behaviour over the synthetic DEMO corpus."""

import unittest

from demo_corpus import DEMO_CHUNKS

from app.modules.assistant.adapters.bm25_retriever import Bm25Retriever
from app.modules.assistant.application.models import Chunk


class Bm25RetrieverTest(unittest.TestCase):
    def setUp(self) -> None:
        self.retriever = Bm25Retriever(DEMO_CHUNKS)

    def test_phone_question_ranks_phone_chunk_first(self) -> None:
        hits = self.retriever.search("Telefon numarası nasıl yazılmalı?", 3)
        self.assertEqual(hits[0].chunk.chunk_id, "demo-telefon")

    def test_diacritic_less_question_finds_the_same_chunk(self) -> None:
        accented = self.retriever.search("Telefon numarası nasıl yazılmalı?", 3)
        plain = self.retriever.search("telefon numarasi nasil yazilmali", 3)
        self.assertEqual(accented[0].chunk.chunk_id, plain[0].chunk.chunk_id)

    def test_question_without_overlap_returns_nothing(self) -> None:
        self.assertEqual(self.retriever.search("bugün hava nasıl", 3), ())

    def test_punctuation_only_question_returns_nothing(self) -> None:
        self.assertEqual(self.retriever.search("???!!", 3), ())

    def test_limit_is_respected_and_scores_are_descending(self) -> None:
        hits = self.retriever.search("DEMO metni numarası", 2)
        self.assertLessEqual(len(hits), 2)
        scores = [hit.score for hit in hits]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_min_score_filters_weak_matches(self) -> None:
        strict = Bm25Retriever(DEMO_CHUNKS, min_score=1e9)
        self.assertEqual(strict.search("telefon", 3), ())

    def test_ties_are_broken_by_chunk_id_deterministically(self) -> None:
        first = self.retriever.search("DEMO metni", 5)
        second = self.retriever.search("DEMO metni", 5)
        self.assertEqual(first, second)
        tied = [hit for hit in first if hit.score == first[0].score]
        ids = [hit.chunk.chunk_id for hit in tied]
        self.assertEqual(ids, sorted(ids))

    def test_document_name_in_the_label_is_searchable(self) -> None:
        chunks = (
            Chunk("x", "Özel Belge Adı, Bölüm", "Bölüm", "gövde metni burada"),
            Chunk("y", "Başka Form, Bölüm", "Bölüm", "başka gövde metni"),
        )
        hits = Bm25Retriever(chunks).search("özel belge adı", 2)
        self.assertEqual(hits[0].chunk.chunk_id, "x")

    def test_question_mostly_about_unknown_terms_is_refused(self) -> None:
        # 'telefon numarası' are in the corpus, the other words are not: weak overall match.
        self.assertEqual(self.retriever.search("Telefon numarası kullanım kılavuzu", 3), ())

    def test_question_fully_covered_by_the_corpus_is_answered(self) -> None:
        self.assertTrue(self.retriever.search("Telefon numarası yazılır", 3))


if __name__ == "__main__":
    unittest.main()
