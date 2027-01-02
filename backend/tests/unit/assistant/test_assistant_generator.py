"""MOCK extractive generator: deterministic, quotes only the best passage."""

import unittest

from demo_corpus import DEMO_CHUNKS

from app.modules.assistant.adapters.mock_generator import MockExtractiveGenerator
from app.modules.assistant.application.models import Chunk, RetrievedChunk


class MockExtractiveGeneratorTest(unittest.TestCase):
    def setUp(self) -> None:
        self.generator = MockExtractiveGenerator()
        self.passages = (RetrievedChunk(DEMO_CHUNKS[0], 3.0), RetrievedChunk(DEMO_CHUNKS[1], 1.0))

    def test_name_marks_it_as_mock(self) -> None:
        self.assertEqual(self.generator.name, "MOCK_EXTRACTIVE")

    def test_output_quotes_the_best_passage_with_its_title(self) -> None:
        result = self.generator.generate("Telefon nasıl?", self.passages)
        self.assertTrue(result.text.startswith(f"{DEMO_CHUNKS[0].title}: "))
        self.assertIn(DEMO_CHUNKS[0].text, result.text)

    def test_used_ids_are_only_the_best_passage(self) -> None:
        result = self.generator.generate("Telefon nasıl?", self.passages)
        self.assertEqual(result.used_chunk_ids, ("demo-telefon",))

    def test_question_text_is_never_echoed(self) -> None:
        result = self.generator.generate("ZZZ-benzersiz-soru", self.passages)
        self.assertNotIn("ZZZ-benzersiz-soru", result.text)

    def test_empty_passages_are_rejected(self) -> None:
        with self.assertRaises(ValueError):
            self.generator.generate("x", ())

    def _long_chunk(self) -> RetrievedChunk:
        filler = [
            f"Genel açıklama satırı numarası {i}, konuyla ilgisiz dolgu metni burada."
            for i in range(12)
        ]
        lines = [*filler, "Bilgisayar Mühendisliği için staj süresi yirmi iş günüdür.", *filler[:3]]
        return RetrievedChunk(Chunk("uzun", "Etiket", "Süreler", "\n".join(lines)), 5.0)

    def test_relevant_line_beyond_the_budget_is_still_shown(self) -> None:
        result = self.generator.generate(
            "Bilgisayar mühendisliği staj süresi", (self._long_chunk(),)
        )
        self.assertIn("Bilgisayar Mühendisliği için staj süresi yirmi iş günüdür.", result.text)
        self.assertNotIn("Genel açıklama satırı numarası 0,", result.text)
        self.assertLessEqual(len(result.text), 600)

    def test_kept_lines_stay_in_original_order(self) -> None:
        chunk = RetrievedChunk(Chunk("s", "E", "T", "alfa beta\nkonu dışı\nbeta alfa gama"), 3.0)
        result = MockExtractiveGenerator().generate("alfa beta gama", (chunk,))
        self.assertLess(result.text.index("alfa beta"), result.text.index("beta alfa gama"))
        self.assertNotIn("konu dışı", result.text)

    def test_without_any_line_overlap_the_chunk_head_is_returned(self) -> None:
        chunk = RetrievedChunk(
            Chunk("s", "Etiket kelimesi", "Başlık", "birinci satır\nikinci satır"), 2.0
        )
        result = MockExtractiveGenerator().generate("etiket", (chunk,))
        self.assertIn("birinci satır", result.text)


if __name__ == "__main__":
    unittest.main()
