"""Settings.assistant_corpus_path comes only from IIMS_ASSISTANT_CORPUS_PATH."""

import os
import unittest
from unittest import mock

from app.core.config import get_settings

_VAR = "IIMS_ASSISTANT_CORPUS_PATH"


class AssistantConfigTest(unittest.TestCase):
    def setUp(self) -> None:
        get_settings.cache_clear()
        self.addCleanup(get_settings.cache_clear)

    def test_default_is_none(self) -> None:
        with mock.patch.dict(os.environ):
            os.environ.pop(_VAR, None)
            get_settings.cache_clear()
            self.assertIsNone(get_settings().assistant_corpus_path)

    def test_blank_value_is_none(self) -> None:
        with mock.patch.dict(os.environ, {_VAR: ""}):
            get_settings.cache_clear()
            self.assertIsNone(get_settings().assistant_corpus_path)

    def test_value_is_carried(self) -> None:
        with mock.patch.dict(os.environ, {_VAR: "/tmp/corpus.json"}):
            get_settings.cache_clear()
            self.assertEqual(get_settings().assistant_corpus_path, "/tmp/corpus.json")


if __name__ == "__main__":
    unittest.main()
