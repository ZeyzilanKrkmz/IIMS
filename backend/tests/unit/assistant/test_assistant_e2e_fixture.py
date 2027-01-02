"""The e2e backend reads a committed synthetic JSON; it must not drift from DEMO_CHUNKS."""

import unittest
from pathlib import Path

from demo_corpus import DEMO_CHUNKS, DEMO_CORPUS_NAME

from app.modules.assistant.corpus.store import load_corpus

E2E_CORPUS = Path(__file__).resolve().parents[2] / "fixtures" / "assistant" / "demo-corpus.json"


class E2eFixtureTest(unittest.TestCase):
    def test_committed_json_matches_the_python_fixture(self) -> None:
        corpus = load_corpus(E2E_CORPUS)
        self.assertEqual(corpus.name, DEMO_CORPUS_NAME)
        self.assertEqual(corpus.chunks, DEMO_CHUNKS)


if __name__ == "__main__":
    unittest.main()
