"""Corpus errors. Messages carry a path and a reason, never document content."""


class CorpusError(Exception):
    """The corpus source or store is missing, malformed or inconsistent."""
