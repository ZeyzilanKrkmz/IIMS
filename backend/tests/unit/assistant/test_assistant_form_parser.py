"""Form markdown parser over invented demo forms (structure copied, text invented)."""

import shutil
import tempfile
import unittest
from pathlib import Path

from app.modules.assistant.corpus.errors import CorpusError
from app.modules.assistant.corpus.form_parser import (
    FORM_SOURCES,
    FormSource,
    parse_form_markdown,
    parse_forms_dir,
)

DEMO_DIR = Path(__file__).resolve().parents[2] / "fixtures" / "assistant" / "demo_forms"
SOURCES = (
    FormSource("demo-form-a.md", "demo-a", "Demo Form A (rev. 01.01.2030)"),
    FormSource("demo-form-b.md", "demo-b", "Demo Form B"),
    FormSource("demo-form-c.md", "demo-c", "Demo Form C"),
    FormSource("demo-form-d.md", "demo-d", "Demo Form D"),
)


def _read(name: str) -> str:
    return (DEMO_DIR / name).read_text(encoding="utf-8")


class FormParserTest(unittest.TestCase):
    def test_allow_list_names_the_seven_real_forms(self) -> None:
        names = {source.filename for source in FORM_SOURCES}
        self.assertEqual(len(FORM_SOURCES), 7)
        self.assertIn("staj-sicil-fisi.md", names)
        self.assertIn("KDYS.FR.0298-issizlik-fonu-katkisi-bilgi-formu.md", names)
        ids = {source.doc_id for source in FORM_SOURCES}
        self.assertEqual(len(ids), 7)

    def test_fields_tables_and_links(self) -> None:
        chunks = parse_form_markdown(_read("demo-form-a.md"), SOURCES[0])
        self.assertEqual(len(chunks), 1)
        chunk = chunks[0]
        self.assertTrue(chunk.chunk_id.startswith("demo-a-"))
        self.assertEqual(chunk.label, "Demo Form A (rev. 01.01.2030), Öğrencinin")
        self.assertIn("Doküman No: DEMO-001", chunk.text)
        self.assertIn("- Adı Soyadı", chunk.text)
        self.assertIn("- Telefon No", chunk.text)
        self.assertIn("- Tarih", chunk.text)
        self.assertIn("Firma Adı: Örnek A.Ş.", chunk.text)
        self.assertIn("test@example.org", chunk.text)
        self.assertNotIn("mailto", chunk.text)
        self.assertNotIn("YORUM-ISARETI", chunk.text)
        self.assertNotIn("…", chunk.text)

    def test_merged_first_cell_inherits_the_previous_section(self) -> None:
        text = parse_form_markdown(_read("demo-form-b.md"), SOURCES[1])[0].text
        self.assertIn("Bölümü: Bölüm A; Zorunlu Staj Türü: Tür X; Staj Süresi (iş günü): 20", text)
        self.assertIn("Bölümü: Bölüm A; Zorunlu Staj Türü: Tür Y; Staj Süresi (iş günü): 15", text)
        self.assertIn("Bölümü: Bölüm B; Zorunlu Staj Türü: Tür Z; Staj Süresi (iş günü): 30", text)

    def test_placeholders_and_checkbox_tables_are_dropped(self) -> None:
        chunks = parse_form_markdown(_read("demo-form-c.md"), SOURCES[2])
        self.assertEqual(len(chunks), 1)
        self.assertIn("Firma", chunks[0].title)
        text = chunks[0].text
        for label in ("- Banka IBAN No", "- Ücret", "- Telefon ve E-posta", "- Staj Tarihleri"):
            self.assertIn(label, text)
        self.assertNotIn("Banka IBAN No: TR", text)
        self.assertNotIn("Rakamla", text)
        self.assertNotIn("[ ]", "\n".join(c.text for c in chunks))

    def test_verification_codes_pins_and_named_contacts_are_removed(self) -> None:
        chunks = parse_form_markdown(_read("demo-form-d.md"), SOURCES[3])
        text = "\n".join(c.text + c.title for c in chunks)
        for secret in (
            "TEST-KOD-1",
            "0000",
            "Test Kişi",
            "E-TEST-SAYI",
            "example.org/takip",
            "01.01.2020-E.1",
        ):
            self.assertNotIn(secret, text, secret)
        self.assertIn("Konu: Demo Konu", text)
        self.assertIn("Adres: Demo Cad. No 1", text)

    def test_parse_forms_dir_reads_the_allow_list(self) -> None:
        chunks = parse_forms_dir(DEMO_DIR, SOURCES)
        self.assertEqual(len({c.chunk_id for c in chunks}), len(chunks))
        self.assertGreaterEqual(len(chunks), 4)

    def test_unlisted_markdown_file_is_an_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            shutil.copytree(DEMO_DIR, Path(tmp) / "f")
            (Path(tmp) / "f" / "unexpected.md").write_text("# x\n", encoding="utf-8")
            with self.assertRaises(CorpusError):
                parse_forms_dir(Path(tmp) / "f", SOURCES)

    def test_missing_listed_file_is_an_error(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            shutil.copytree(DEMO_DIR, Path(tmp) / "f")
            (Path(tmp) / "f" / "demo-form-b.md").unlink()
            with self.assertRaises(CorpusError):
                parse_forms_dir(Path(tmp) / "f", SOURCES)

    def test_missing_directory_is_an_error(self) -> None:
        with self.assertRaises(CorpusError):
            parse_forms_dir(DEMO_DIR / "nope", SOURCES)

    def test_banner_only_line_does_not_make_a_chunk(self) -> None:
        text = "**-GİZLİ-**\n\n# BAŞLIK\n\n## Gerçek Bölüm\n\nAçıklama satırı burada.\n"
        chunks = parse_form_markdown(text, SOURCES[0])
        self.assertEqual([c.title for c in chunks], ["Gerçek Bölüm"])
        self.assertNotIn("GİZLİ", "\n".join(c.text for c in chunks))


if __name__ == "__main__":
    unittest.main()
