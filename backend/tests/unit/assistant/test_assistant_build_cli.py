"""The corpus build command: merges S1 + forms, refuses to write outside private-data."""

import contextlib
import io
import tempfile
import unittest
from pathlib import Path

from app.modules.assistant.corpus.build import CORPUS_NAME, main
from app.modules.assistant.corpus.form_parser import FormSource
from app.modules.assistant.corpus.store import load_corpus

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "assistant"
S1 = FIXTURES / "demo_s1.html"
FORMS = FIXTURES / "demo_forms"
IDS = frozenset({"m1", "m2", "m3"})
SOURCES = (
    FormSource("demo-form-a.md", "demo-a", "Demo Form A"),
    FormSource("demo-form-b.md", "demo-b", "Demo Form B"),
    FormSource("demo-form-c.md", "demo-c", "Demo Form C"),
    FormSource("demo-form-d.md", "demo-d", "Demo Form D"),
)


class BuildCliTest(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = Path(self._tmp.name) / "private-data"
        self.root.mkdir()

    def _run(self, *args: str) -> tuple[int, str, str]:
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(
                list(args),
                private_root=self.root,
                expected_rule_ids=IDS,
                form_sources=SOURCES,
            )
        return code, out.getvalue(), err.getvalue()

    def test_success_merges_both_sources_and_reports_counts_only(self) -> None:
        target = self.root / "assistant-corpus" / "c.json"
        code, stdout, _ = self._run(
            "--source", str(S1), "--forms-dir", str(FORMS), "--out", str(target)
        )
        self.assertEqual(code, 0)
        corpus = load_corpus(target)
        ids = {chunk.chunk_id for chunk in corpus.chunks}
        self.assertEqual(corpus.name, CORPUS_NAME)
        self.assertIn("m1", ids)
        self.assertTrue(any(i.startswith("demo-a-") for i in ids))
        self.assertIn(str(target), stdout)
        self.assertNotIn("Sekiz hanedir", stdout)

    def test_output_outside_private_root_is_refused(self) -> None:
        outside = Path(self._tmp.name) / "outside.json"
        code, _, stderr = self._run(
            "--source", str(S1), "--forms-dir", str(FORMS), "--out", str(outside)
        )
        self.assertEqual(code, 2)
        self.assertFalse(outside.exists())
        self.assertIn("private-data", stderr)

    def test_escape_hatch_allows_a_different_location(self) -> None:
        outside = Path(self._tmp.name) / "outside.json"
        code, _, _ = self._run(
            "--source", str(S1), "--forms-dir", str(FORMS), "--out", str(outside),
            "--allow-outside-private-data",
        )  # fmt: skip
        self.assertEqual(code, 0)
        self.assertTrue(outside.exists())

    def test_missing_source_file_returns_1(self) -> None:
        code, _, _ = self._run("--source", str(FIXTURES / "nope.html"), "--forms-dir", str(FORMS))
        self.assertEqual(code, 1)

    def test_missing_forms_directory_returns_1(self) -> None:
        code, _, _ = self._run("--source", str(S1), "--forms-dir", str(FORMS / "nope"))
        self.assertEqual(code, 1)

    def test_structure_mismatch_returns_1_with_a_reason(self) -> None:
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(
                ["--source", str(S1), "--forms-dir", str(FORMS)],
                private_root=self.root,
                expected_rule_ids=frozenset({"m1", "m2", "m3", "m4"}),
                form_sources=SOURCES,
            )
        self.assertEqual(code, 1)
        self.assertIn("mismatch", err.getvalue())


if __name__ == "__main__":
    unittest.main()
