"""Build the assistant corpus from the LOCAL official documents.

Usage (from ``backend/``)::

    python -m app.modules.assistant.corpus.build --source <path to denetim_kurallari.html>

The S1 HTML and the form templates stay outside git; the derived JSON is written under
the git-ignored ``private-data/`` folder and is refused anywhere else unless
``--allow-outside-private-data`` is given, because the JSON holds the same official text.
Only counts and paths are printed, never document content.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Sequence
from pathlib import Path

from app.modules.assistant.application.models import Corpus

from .errors import CorpusError
from .form_parser import FORM_SOURCES, FormSource, parse_forms_dir
from .s1_parser import S1_V1_RULE_IDS, parse_s1_html
from .store import write_corpus

CORPUS_NAME = "EK-1 kuralları (S1 v1) ve staj formları"
_REPO_ROOT = Path(__file__).resolve().parents[5]
DEFAULT_PRIVATE_ROOT = _REPO_ROOT / "private-data"
DEFAULT_FORMS_DIR = _REPO_ROOT / "docs" / "chatbot"
_DEFAULT_OUT_NAME = Path("assistant-corpus") / "s1-v1.json"


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="corpus.build", description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="S1 denetim_kurallari.html")
    parser.add_argument("--forms-dir", type=Path, default=DEFAULT_FORMS_DIR)
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--allow-outside-private-data", action="store_true")
    return parser


def _inside(path: Path, root: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
    except ValueError:
        return False
    return True


def main(
    argv: Sequence[str] | None = None,
    *,
    private_root: Path = DEFAULT_PRIVATE_ROOT,
    expected_rule_ids: frozenset[str] = S1_V1_RULE_IDS,
    form_sources: tuple[FormSource, ...] = FORM_SOURCES,
) -> int:
    """Run the build; returns 0 on success, 1 on a source/corpus problem, 2 on a bad target."""
    args = _parser().parse_args(argv)
    out: Path = args.out if args.out is not None else private_root / _DEFAULT_OUT_NAME
    if not args.allow_outside_private_data and not _inside(out, private_root):
        print("refusing to write outside private-data/ (use --allow-outside-private-data)",
              file=sys.stderr)  # fmt: skip
        return 2
    try:
        html = args.source.read_text(encoding="utf-8")
        s1 = parse_s1_html(html, expected_rule_ids=expected_rule_ids)
        forms = parse_forms_dir(args.forms_dir, form_sources)
        write_corpus(Corpus(CORPUS_NAME, (*s1.chunks, *forms)), out)
    except OSError as exc:
        print(f"{args.source}: cannot read source ({type(exc).__name__})", file=sys.stderr)
        return 1
    except CorpusError as exc:
        print(str(exc), file=sys.stderr)
        return 1
    print(f"chunks: {len(s1.chunks) + len(forms)} (S1: {len(s1.chunks)}, forms: {len(forms)})"
          f" -> {out}")  # fmt: skip
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
