"""Turkish-aware text folding and tokenisation (no external dependency).

Why: users type with or without diacritics ("basvurum" vs "başvurum"), and Python's
``str.lower`` mishandles the Turkish dotted/dotless I. Folding both the corpus and the
question to ASCII makes matching insensitive to that, and a short prefix "stem" lets
simple inflections ("telefon", "telefonu") meet without a morphological analyser.
"""

from __future__ import annotations

import re

STEM_LENGTH = 5

_FOLD_TABLE = str.maketrans("çğıöşü", "cgiosu")
_WORD = re.compile(r"[a-z0-9]+")
_STOPWORDS = frozenset(
    {
        "mi",
        "mu",
        "ne",
        "nedir",
        "nasil",
        "icin",
        "bir",
        "ve",
        "ile",
        "de",
        "da",
        "bu",
        "su",
        "o",
        "midir",
        "mudur",
        # Question words that never occur in the official texts; left in, they would look
        # like "unknown terms" and drag the coverage of a perfectly answerable question down.
        "kac",
        "kadar",
        "hangi",
        "kim",
        "kime",
        "kimin",
        "nerede",
        "neden",
        "zaman",
    }
)


def fold(text: str) -> str:
    """Lower-case Turkish text and reduce it to ASCII letters (ç ğ ı ö ş ü -> c g i o s u)."""
    return text.replace("İ", "i").replace("I", "ı").lower().translate(_FOLD_TABLE)


def fold_words(text: str) -> tuple[str, ...]:
    """Folded words and digit runs, without stemming or stopword removal."""
    return tuple(_WORD.findall(fold(text)))


def tokenize(text: str) -> tuple[str, ...]:
    """Folded, stopword-free tokens; long alphabetic tokens are cut to ``STEM_LENGTH``."""
    tokens: list[str] = []
    for word in fold_words(text):
        if word in _STOPWORDS:
            continue
        tokens.append(word if word.isdigit() else word[:STEM_LENGTH])
    return tuple(tokens)
