"""S1 HTML parser over the synthetic demo_s1.html (structure copied, text invented)."""

import unittest
from pathlib import Path

from app.modules.assistant.corpus.errors import CorpusError
from app.modules.assistant.corpus.s1_parser import S1_V1_RULE_IDS, parse_s1_html

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures" / "assistant" / "demo_s1.html"
HTML = FIXTURE.read_text(encoding="utf-8")
IDS = frozenset({"m1", "m2", "m3"})


class S1ParserTest(unittest.TestCase):
    def setUp(self) -> None:
        self.corpus = parse_s1_html(HTML, expected_rule_ids=IDS)
        self.by_id = {chunk.chunk_id: chunk for chunk in self.corpus.chunks}

    def test_real_rule_set_is_the_25_active_rules(self) -> None:
        self.assertEqual(len(S1_V1_RULE_IDS), 25)
        self.assertNotIn("m23", S1_V1_RULE_IDS)
        self.assertNotIn("m24", S1_V1_RULE_IDS)
        self.assertEqual(self.corpus.name, "S1 v1")

    def test_rule_chunks_carry_id_label_and_title(self) -> None:
        chunk = self.by_id["m1"]
        self.assertEqual(chunk.label, "S1 v1, madde 1")
        self.assertEqual(chunk.title, "Demo numara doğru mu?")
        self.assertIn("Sekiz hanedir.", chunk.text)
        self.assertIn("DDDD düzenine uyar.", chunk.text)
        self.assertIn("Demo not metni.", chunk.text)
        self.assertIn("Hane: 1-4; Anlamı: Yıl", chunk.text)

    def test_conditions_are_newline_separated(self) -> None:
        self.assertIn("Sekiz hanedir.\nDDDD düzenine uyar.", self.by_id["m1"].text)

    def test_excluded_material_never_reaches_a_chunk(self) -> None:
        everything = "\n".join(c.text + c.title + c.label for c in self.corpus.chunks)
        for banned in (
            "YONTEM-ISARETI",
            "FOOTER-ISARETI",
            "NAV-ISARETI",
            "KALDIRILDI-ISARETI",
            "Örnek 07",
            "Kuralla karar",
            "Modelle karar",
            "Model ve PDF incelemesi",
        ):
            self.assertNotIn(banned, everything, banned)

    def test_unnumbered_example_is_kept(self) -> None:
        self.assertIn("Doğru 20230001 geçerlidir.", self.by_id["m1"].text)

    def test_definition_chunks(self) -> None:
        chunk = self.by_id["tanim-demo-telefon-bicimi"]
        self.assertEqual(chunk.label, "S1 v1, ortak tanım: Demo telefon biçimi")
        self.assertIn("Numara 10 hanelidir.", chunk.text)
        self.assertIn("tanim-e-h-demo-alani", self.by_id)

    def test_calendar_chunks(self) -> None:
        akademik = self.by_id["takvim-akademik"]
        self.assertIn("DEMO takvim açıklaması.", akademik.text)
        self.assertIn("Eğitim yılı: 2030-31; Sınavlar: 01.06–10.06.2031", akademik.text)
        self.assertEqual(akademik.label, "S1 v1, akademik takvim")
        self.assertIn("2031: 15.07–13.09.2031 (Demo tatil)", self.by_id["takvim-yaz-donemi"].text)
        self.assertIn("Yıl: 2031; Bayram: 01.06–05.06.2031", self.by_id["takvim-bayram"].text)

    def test_missing_expected_rule_is_an_error(self) -> None:
        with self.assertRaises(CorpusError):
            parse_s1_html(HTML, expected_rule_ids=frozenset({"m1", "m2", "m3", "m4"}))

    def test_unexpected_rule_is_an_error(self) -> None:
        with self.assertRaises(CorpusError):
            parse_s1_html(HTML, expected_rule_ids=frozenset({"m1", "m2"}))

    def test_duplicate_rule_id_is_an_error(self) -> None:
        duplicated = HTML.replace('id="m3"', 'id="m2"')
        with self.assertRaises(CorpusError):
            parse_s1_html(duplicated, expected_rule_ids=frozenset({"m1", "m2"}))

    def test_changed_calendar_structure_is_an_error(self) -> None:
        broken = HTML.replace('<div class="pencere" role="list">', '<div class="baska">')
        with self.assertRaises(CorpusError):
            parse_s1_html(broken, expected_rule_ids=IDS)


if __name__ == "__main__":
    unittest.main()
