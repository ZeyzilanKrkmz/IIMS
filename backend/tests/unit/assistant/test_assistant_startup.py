"""App start-up wiring for the assistant: corpus file -> service, fail loudly if broken."""

import dataclasses
import tempfile
import unittest
from pathlib import Path

from demo_corpus import DEMO_CHUNKS, DEMO_CORPUS_NAME

from app.core.config import get_settings
from app.main import _build_assistant, create_app
from app.modules.assistant.application.models import Corpus
from app.modules.assistant.corpus.errors import CorpusError
from app.modules.assistant.corpus.store import write_corpus


class StartupTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.path = Path(self._tmp.name) / "corpus.json"

    def _settings(self, path: str | None):  # type: ignore[no-untyped-def]
        return dataclasses.replace(get_settings(), assistant_corpus_path=path)

    def test_unset_path_means_no_assistant(self) -> None:
        self.assertIsNone(_build_assistant(self._settings(None)))

    def test_valid_corpus_file_builds_a_working_service(self) -> None:
        write_corpus(Corpus(DEMO_CORPUS_NAME, DEMO_CHUNKS), self.path)
        service = _build_assistant(self._settings(str(self.path)))
        self.assertIsNotNone(service)
        assert service is not None
        answer = service.ask("Telefon numarası nasıl yazılmalı?")
        self.assertEqual(answer.sources[0].chunk_id, "demo-telefon")
        self.assertEqual(answer.corpus, DEMO_CORPUS_NAME)
        self.assertEqual(answer.generator, "MOCK_EXTRACTIVE")

    def test_missing_file_is_a_startup_error_not_a_silent_fallback(self) -> None:
        with self.assertRaises(CorpusError):
            _build_assistant(self._settings(str(self.path)))

    def test_malformed_file_is_a_startup_error(self) -> None:
        self.path.write_text("{oops", encoding="utf-8")
        with self.assertRaises(CorpusError):
            _build_assistant(self._settings(str(self.path)))

    def test_create_app_accepts_an_injected_service(self) -> None:
        write_corpus(Corpus(DEMO_CORPUS_NAME, DEMO_CHUNKS), self.path)
        service = _build_assistant(self._settings(str(self.path)))
        self.assertIsNotNone(create_app(assistant_service=service))


if __name__ == "__main__":
    unittest.main()
