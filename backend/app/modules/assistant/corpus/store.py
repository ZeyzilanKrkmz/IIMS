"""Local JSON corpus store (written by the build command, read at app start-up).

The file is derived from official documents and lives under the git-ignored
``private-data/`` folder. Errors name the path and the reason only, so a malformed
corpus can never leak its own content into logs.
"""

from __future__ import annotations

import json
from pathlib import Path

from app.modules.assistant.application.models import Chunk, Corpus

from .errors import CorpusError

_SCHEMA_VERSION = 1
_FIELDS = ("chunk_id", "label", "title", "text")


def _check_unique_non_empty(corpus: Corpus, where: str) -> None:
    if not corpus.name.strip():
        raise CorpusError(f"{where}: corpus name is blank")
    if not corpus.chunks:
        raise CorpusError(f"{where}: corpus has no chunks")
    seen: set[str] = set()
    for chunk in corpus.chunks:
        fields = (chunk.chunk_id, chunk.label, chunk.title, chunk.text)
        if not all(value.strip() for value in fields):
            raise CorpusError(f"{where}: a chunk has a blank field")
        if chunk.chunk_id in seen:
            raise CorpusError(f"{where}: duplicate chunk_id")
        seen.add(chunk.chunk_id)


def write_corpus(corpus: Corpus, path: Path) -> None:
    """Validate and write ``corpus`` as UTF-8 JSON, creating parent folders."""
    _check_unique_non_empty(corpus, str(path))
    payload = {
        "schema_version": _SCHEMA_VERSION,
        "name": corpus.name,
        "chunks": [
            {"chunk_id": c.chunk_id, "label": c.label, "title": c.title, "text": c.text}
            for c in corpus.chunks
        ],
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def load_corpus(path: Path) -> Corpus:
    """Read and validate a corpus file; any problem raises ``CorpusError``."""
    where = str(path)
    try:
        raw = path.read_text(encoding="utf-8")
    except OSError as exc:
        raise CorpusError(f"{where}: cannot read corpus file ({type(exc).__name__})") from exc
    try:
        data = json.loads(raw)
    except ValueError as exc:
        raise CorpusError(f"{where}: corpus file is not valid JSON") from exc
    if not isinstance(data, dict) or data.get("schema_version") != _SCHEMA_VERSION:
        raise CorpusError(f"{where}: unsupported corpus schema")
    name, items = data.get("name"), data.get("chunks")
    if not isinstance(name, str) or not isinstance(items, list):
        raise CorpusError(f"{where}: corpus structure is invalid")
    chunks: list[Chunk] = []
    for item in items:
        if not isinstance(item, dict) or not all(isinstance(item.get(f), str) for f in _FIELDS):
            raise CorpusError(f"{where}: a chunk is malformed")
        chunks.append(Chunk(item["chunk_id"], item["label"], item["title"], item["text"]))
    corpus = Corpus(name, tuple(chunks))
    _check_unique_non_empty(corpus, where)
    return corpus
