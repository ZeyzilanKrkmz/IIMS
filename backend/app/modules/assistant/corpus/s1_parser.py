"""Parser for the official S1 rule document (denetim_kurallari.html, v1, 17.10.2026).

The raw HTML is never committed; this module only turns a local copy into citable
chunks. Deliberately NOT ingested: the evaluation-method section and the footer (study
methodology, not student guidance), removed rules, the per-rule decision-type badges
(internal audit mechanics) and every "Örnek NN" line (it points at the 19-document
review set). Structure drift (a missing or extra rule, a changed calendar layout) fails
loudly instead of producing a silently incomplete corpus.
"""

from __future__ import annotations

import re

from app.modules.assistant.application.models import Chunk, Corpus
from app.modules.assistant.application.text import fold_words

from ._html_tree import Node, build_tree, find_all, text
from .errors import CorpusError

S1_CORPUS_NAME = "S1 v1"
S1_V1_RULE_IDS: frozenset[str] = frozenset({f"m{n}" for n in (*range(0, 23), 25, 26)})

_RULE_ID = re.compile(r"m(\d+)")
_REVIEW_SET_EXAMPLE = re.compile(r"Örnek\s*\d+")


def _table_lines(table: Node) -> list[str]:
    rows = [[text(cell) for cell in row.elements()] for row in find_all(table, "tr")]
    if len(rows) < 2:
        return []
    header, body = rows[0], rows[1:]
    lines = ["; ".join(f"{h}: {c}" for h, c in zip(header, row, strict=False) if c) for row in body]
    return [line for line in lines if line]


def _list_lines(items: Node) -> list[str]:
    lines: list[str] = []
    for li in find_all(items, "li"):
        if "ornekler" in items.classes():
            line = " ".join(text(part) for part in li.elements())
            if _REVIEW_SET_EXAMPLE.search(line):
                continue
        else:
            line = text(li)
        if line:
            lines.append(line)
    return lines


def _block_lines(container: Node) -> list[str]:
    lines: list[str] = []
    for child in container.elements():
        if "kural-ust" in child.classes():
            continue
        if child.tag in ("ul", "ol"):
            lines.extend(_list_lines(child))
        elif child.tag == "table":
            lines.extend(_table_lines(child))
        elif line := text(child):
            lines.append(line)
    return lines


def _chunk(chunk_id: str, label: str, title: str, lines: list[str]) -> Chunk:
    body = "\n".join(lines) if lines else title
    return Chunk(chunk_id=chunk_id, label=f"{S1_CORPUS_NAME}, {label}", title=title, text=body)


def _definition_chunks(root: Node) -> list[Chunk]:
    sections = find_all(root, "section", id_="tanimlar")
    if not sections:
        raise CorpusError("S1: definitions section not found")
    chunks: list[Chunk] = []
    for tanim in find_all(sections[0], "div", cls="tanim"):
        heading = find_all(tanim, "h3")
        if not heading:
            raise CorpusError("S1: a definition has no title")
        title = text(heading[0])
        lines = _block_lines(Node("div", {}, [c for c in tanim.children if c is not heading[0]]))
        chunks.append(
            _chunk("tanim-" + "-".join(fold_words(title)), f"ortak tanım: {title}", title, lines)
        )
    if not chunks:
        raise CorpusError("S1: no definitions found")
    return chunks


def _rule_chunks(root: Node, expected: frozenset[str]) -> list[Chunk]:
    found: dict[str, Chunk] = {}
    for article in find_all(root, "article", cls="kural"):
        rule_id = article.attrs.get("id", "")
        if "kaldirildi" in article.classes() or not _RULE_ID.fullmatch(rule_id):
            continue
        if rule_id in found:
            raise CorpusError(f"S1: duplicate rule id {rule_id}")
        headings = find_all(article, "h4")
        if not headings:
            raise CorpusError(f"S1: rule {rule_id} has no title")
        containers = find_all(article, "div", cls="kural-govde")
        lines = _block_lines(containers[0]) if containers else []
        number = rule_id[1:]
        found[rule_id] = _chunk(rule_id, f"madde {number}", text(headings[0]), lines)
    missing, unexpected = expected - found.keys(), found.keys() - expected
    if missing or unexpected:
        raise CorpusError(
            f"S1: rule set mismatch (missing: {sorted(missing)}, unexpected: {sorted(unexpected)})"
        )
    return [found[key] for key in sorted(found, key=lambda k: int(k[1:]))]


def _calendar_chunks(root: Node) -> list[Chunk]:
    sections = find_all(root, "section", id_="takvim")
    if not sections:
        raise CorpusError("S1: calendar section not found")
    section = sections[0]
    tables = find_all(section, "table")
    windows = find_all(section, "div", cls="pencere")
    if len(tables) != 2 or len(windows) != 1:
        raise CorpusError("S1: calendar layout changed (expected 2 tables and 1 window list)")
    intro = [text(p) for p in find_all(section, "p", cls="bolum-aciklama")]
    source = [text(p) for p in find_all(section, "p", cls="kaynak")]
    window_lines: list[str] = []
    for item in [d for d in find_all(windows[0], "div") if d.attrs.get("role") == "listitem"]:
        parts = [text(part) for part in item.elements()]
        if len(parts) < 2:
            raise CorpusError("S1: calendar window entry is malformed")
        notes = f" ({'; '.join(parts[2:])})" if parts[2:] else ""
        window_lines.append(f"{parts[0]}: {parts[1]}{notes}")
    return [
        _chunk(
            "takvim-akademik",
            "akademik takvim",
            "Akademik takvim",
            [*intro, *_table_lines(tables[0])],
        ),
        _chunk(
            "takvim-yaz-donemi",
            "yaz stajı dönemi",
            "Yaz stajı yapılabilecek dönem",
            window_lines,
        ),
        _chunk(
            "takvim-bayram",
            "yaz dönemine düşen bayramlar",
            "Yaz dönemine düşen bayramlar",
            [*_table_lines(tables[1]), *source],
        ),
    ]


def parse_s1_html(html: str, *, expected_rule_ids: frozenset[str] = S1_V1_RULE_IDS) -> Corpus:
    """Turn the S1 HTML into a corpus; a structure mismatch raises ``CorpusError``."""
    root = build_tree(html)
    chunks = [
        *_definition_chunks(root),
        *_rule_chunks(root, expected_rule_ids),
        *_calendar_chunks(root),
    ]
    return Corpus(S1_CORPUS_NAME, tuple(chunks))
