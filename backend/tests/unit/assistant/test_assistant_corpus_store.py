"""Corpus JSON store: round trip and loud failure on a bad file."""

import json
import tempfile
import unittest
from pathlib import Path

from app.modules.assistant.application.models import Chunk, Corpus
from app.modules.assistant.corpus.errors import CorpusError
from app.modules.assistant.corpus.store import load_corpus, write_corpus

CORPUS = Corpus(
    "DEMO-FIXTURE",
    (Chunk("a", "L1", "Başlık ö", "Metin ş"), Chunk("b", "L2", "T2", "X2")),
)


class StoreTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.path = Path(self._tmp.name) / "sub" / "corpus.json"

    def _write_raw(self, data: object) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(data), encoding="utf-8")

    def test_round_trip_is_lossless_and_utf8(self) -> None:
        write_corpus(CORPUS, self.path)
        self.assertEqual(load_corpus(self.path), CORPUS)
        raw = self.path.read_text(encoding="utf-8")
        self.assertIn("Başlık ö", raw)
        self.assertEqual(json.loads(raw)["schema_version"], 1)

    def test_missing_file_is_an_error(self) -> None:
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_invalid_json_is_an_error(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text("{not json", encoding="utf-8")
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_wrong_schema_version_is_an_error(self) -> None:
        self._write_raw({"schema_version": 2, "name": "x", "chunks": []})
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_empty_chunk_list_is_an_error(self) -> None:
        self._write_raw({"schema_version": 1, "name": "x", "chunks": []})
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_duplicate_chunk_id_is_an_error(self) -> None:
        chunk = {"chunk_id": "a", "label": "l", "title": "t", "text": "x"}
        self._write_raw({"schema_version": 1, "name": "x", "chunks": [chunk, chunk]})
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_blank_field_is_an_error(self) -> None:
        chunk = {"chunk_id": "a", "label": "", "title": "t", "text": "x"}
        self._write_raw({"schema_version": 1, "name": "x", "chunks": [chunk]})
        with self.assertRaises(CorpusError):
            load_corpus(self.path)

    def test_error_message_never_contains_file_content(self) -> None:
        chunk = {"chunk_id": "a", "label": "", "title": "t", "text": "GIZLI-ICERIK"}
        self._write_raw({"schema_version": 1, "name": "x", "chunks": [chunk]})
        with self.assertRaises(CorpusError) as caught:
            load_corpus(self.path)
        self.assertNotIn("GIZLI-ICERIK", str(caught.exception))

    def test_writing_a_corpus_with_duplicate_ids_is_refused(self) -> None:
        dup = Corpus("x", (Chunk("a", "l", "t", "x"), Chunk("a", "l2", "t2", "y")))
        with self.assertRaises(CorpusError):
            write_corpus(dup, self.path)


if __name__ == "__main__":
    unittest.main()
