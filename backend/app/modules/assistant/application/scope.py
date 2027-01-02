"""Out-of-scope detection for personal application/document questions (ADR-0007 rule 4).

This is a HEURISTIC, not a classifier: it looks for first-person possessive or past-tense
forms about the student's own application or document. It is deliberately conservative
and not exhaustive. When it misses, the assistant still only returns corpus text and has
no access to personal data, so a miss can not leak anything; it can only give a general
answer to a personal question.
"""

from __future__ import annotations

from .text import fold_words

_PERSONAL_PREFIXES = (
    "basvurum",
    "belgem",
    "formum",
    "revizyonum",
    "dosyam",
    "durumum",
    "yukledim",
    "yukledig",
    "gonderdim",
    "gonderdig",
    "numaram",
)
_FIRST_PERSON = frozenset({"benim", "bana"})
_SUBJECT_PREFIXES = ("basvuru", "belge", "form", "dosya", "staj")


def is_out_of_scope(question: str) -> bool:
    """True when the question is about the asker's own application or document."""
    words = fold_words(question)
    if any(word.startswith(_PERSONAL_PREFIXES) for word in words):
        return True
    if _FIRST_PERSON.intersection(words):
        return any(word.startswith(_SUBJECT_PREFIXES) for word in words)
    return False
