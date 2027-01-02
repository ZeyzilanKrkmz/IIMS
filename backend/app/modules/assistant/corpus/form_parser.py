"""Parser for the official form templates kept locally in ``docs/chatbot/`` (markdown).

Only an allow-list of known files is read, so an unreviewed document can never enter
the corpus by being dropped into the folder. Each heading starts a chunk. Tables become
readable text; fill-in placeholders (dots, ellipses, ``[ ]``, ``TR``...) are dropped and
a field whose value is a placeholder is listed by name only. Lines that carry a
document-verification code, a PIN, a tracking address, a named contact person or a
document number are removed whole: they are secrets or personal data and an FAQ never
needs them.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from app.modules.assistant.application.models import Chunk
from app.modules.assistant.application.text import fold, fold_words

from .errors import CorpusError


@dataclass(frozen=True)
class FormSource:
    """One allow-listed form file and how its chunks are identified and cited."""

    filename: str
    doc_id: str
    label: str


FORM_SOURCES: tuple[FormSource, ...] = (
    FormSource("staj-defteri-kapak.md", "staj-defteri-kapak", "Staj Defteri Kapağı"),
    FormSource("staj-defteri-sayfa.md", "staj-defteri-sayfa", "Staj Defteri Sayfası"),
    FormSource("staj-sicil-fisi.md", "staj-sicil-fisi", "Staj Sicil Fişi, rev. 15.02.2023"),
    FormSource(
        "staj-zorunluluk-belgesi.md",
        "staj-zorunluluk-belgesi",
        "Staj Zorunluluk Belgesi, Dekanlık, 04.02.2022",
    ),
    FormSource(
        "KDYS.FR.0296-staj-kabul-formu-yaz-staji.md",
        "kdys-0296",
        "EK-1 Yaz Stajı Kabul Formu (KDYS.FR.0296, rev. 08.07.2026)",
    ),
    FormSource(
        "KDYS.FR.0297-staj-kabul-formu-donem-ici.md",
        "kdys-0297",
        "EK-1A Dönem İçi Staj Kabul Formu (KDYS.FR.0297, rev. 08.07.2026)",
    ),
    FormSource(
        "KDYS.FR.0298-issizlik-fonu-katkisi-bilgi-formu.md",
        "kdys-0298",
        "EK-2 İşsizlik Fonu Katkısı Bilgi Formu (KDYS.FR.0298, rev. 08.07.2026)",
    ),
)

_COMMENT = re.compile(r"<!--.*?-->", re.DOTALL)
_HEADING = re.compile(r"^#{1,6}\s+(.*)$")
_LINK = re.compile(r"\[([^\]]*)\]\([^)]*\)")
_SEPARATOR_CELL = re.compile(r":?-{3,}:?")
_DENIED = (
    "dogrulama kodu",
    "pin kodu",
    "belge takip",
    "bilgi icin",
    "kep adresi",
    "evrak tarih ve sayisi",
)
_MAX_FILL_IN_LINE = 80


def _clean(value: str) -> str:
    """Strip markdown emphasis, escapes and links; keep the visible text."""
    value = _LINK.sub(r"\1", value).replace("\\*", "").replace("*", "").replace("\\", "")
    value = re.sub(r"\(\s*\)", "", value)
    return re.sub(r"\s+", " ", value).strip()


def _is_denied(raw: str) -> bool:
    folded = fold(raw)
    return any(pattern in folded for pattern in _DENIED)


def _has_fill_in_run(value: str) -> bool:
    return value.count("…") >= 2 or bool(re.search(r"\.{2,}", value))


def _is_placeholder(cell: str) -> bool:
    value = cell.strip()
    return (
        not value
        or bool(re.fullmatch(r"[\s.…/\-–—·:\[\]]*", value))
        or value == "TR"
        or bool(re.fullmatch(r"(?:Tel:|E-posta:|·|\s)+", value))
        or _has_fill_in_run(value)
    )


def _split_row(line: str) -> list[str]:
    return [_clean(cell) for cell in line.strip().strip("|").split("|")]


def _is_separator_row(row: list[str]) -> bool:
    cells = [c for c in row if c]
    return bool(cells) and all(_SEPARATOR_CELL.fullmatch(c) for c in cells)


def _render_table(block: list[str]) -> list[str]:
    rows = [_split_row(line) for line in block if not _is_denied(line)]
    rows = [r for r in rows if not _is_separator_row(r)]
    rows = [r for r in rows if not (r and fold(r[0]) == "sayi")]
    if len(rows) < 2:
        return []
    header, body = rows[0], rows[1:]
    out: list[str] = []
    inherited = ""
    for row in body:
        first = row[0] if row and row[0] else inherited
        if row and row[0]:
            inherited = row[0]
        rest = row[1:]
        if _is_placeholder(first):
            continue
        if len(header) == 2:
            value = rest[0] if rest else ""
            out.append(f"- {first}" if _is_placeholder(value) else f"{first}: {value}")
            continue
        pairs = [
            f"{name}: {cell}" if name else cell
            for name, cell in zip(header[1:], rest, strict=False)
            if not _is_placeholder(cell)
        ]
        head = f"{header[0]}: {first}" if header[0] else first
        out.append("; ".join([head, *pairs]) if pairs else f"- {first}")
    return out


def _clean_line(raw: str) -> str:
    line = raw.strip()
    if not line or set(line) <= {"-", "*", "_"} or _is_denied(line):
        return ""
    cleaned = _clean(re.sub(r"^>\s*", "", line))
    if re.fullmatch(r"-[^\s-]+-", cleaned):  # a lone confidentiality banner such as -GİZLİ-
        return ""
    if _has_fill_in_run(cleaned) and len(cleaned) < _MAX_FILL_IN_LINE:
        return ""
    return re.sub(r"[.…]{2,}", "…", cleaned)


def _render_lines(lines: list[str]) -> list[str]:
    out: list[str] = []
    index = 0
    while index < len(lines):
        if lines[index].strip().startswith("|"):
            end = index
            while end < len(lines) and lines[end].strip().startswith("|"):
                end += 1
            out.extend(_render_table([line.strip() for line in lines[index:end]]))
            index = end
            continue
        if cleaned := _clean_line(lines[index]):
            out.append(cleaned)
        index += 1
    return out


def _split_sections(text: str) -> list[tuple[str, list[str]]]:
    sections: list[tuple[str, list[str]]] = [("", [])]
    for line in text.splitlines():
        match = _HEADING.match(line.strip())
        if match:
            sections.append((_clean(match.group(1)), []))
        else:
            sections[-1][1].append(line)
    return sections


def parse_form_markdown(text: str, source: FormSource) -> tuple[Chunk, ...]:
    """Chunks of one form; a section that renders to nothing produces no chunk."""
    chunks: list[Chunk] = []
    used: set[str] = set()
    for title, lines in _split_sections(_COMMENT.sub("", text)):
        body = _render_lines(lines)
        if not body:
            continue
        slug = "-".join(fold_words(title))[:60]
        chunk_id = f"{source.doc_id}-{slug}" if slug else source.doc_id
        suffix, candidate = 2, chunk_id
        while candidate in used:
            candidate, suffix = f"{chunk_id}-{suffix}", suffix + 1
        used.add(candidate)
        shown = title or source.label
        chunks.append(
            Chunk(
                chunk_id=candidate,
                label=f"{source.label}, {shown}",
                title=shown,
                text="\n".join(body),
            )
        )
    return tuple(chunks)


def parse_forms_dir(
    directory: Path, sources: tuple[FormSource, ...] = FORM_SOURCES
) -> tuple[Chunk, ...]:
    """Parse every allow-listed form in ``directory``; anything else is an error."""
    if not directory.is_dir():
        raise CorpusError(f"{directory}: forms directory not found")
    allowed = {source.filename for source in sources}
    present = {path.name for path in directory.glob("*.md")}
    if unlisted := sorted(present - allowed):
        raise CorpusError(f"{directory}: unlisted markdown files present: {unlisted}")
    if missing := sorted(allowed - present):
        raise CorpusError(f"{directory}: allow-listed forms missing: {missing}")
    chunks: list[Chunk] = []
    for source in sources:
        try:
            content = (directory / source.filename).read_text(encoding="utf-8")
        except OSError as exc:
            raise CorpusError(f"{directory / source.filename}: cannot read form") from exc
        chunks.extend(parse_form_markdown(content, source))
    return tuple(chunks)
