"""Student name normalization for BR-EK1-002 (docs/07 section 6 ``name_base``).

S1 criterion: non-empty; only letters (Turkish included) and spaces; at least
two words; each word at least two letters. Unlike M15 (supervisor name), M2 does
not accept a dotted single-letter abbreviation (docs/07 section 6.2). Punctuation
and digits are never stripped to rescue an invalid value.
"""

from __future__ import annotations

import unicodedata


def normalize(value: str) -> str:
    """Return the NFC-normalized form of ``value`` (no other change)."""
    return unicodedata.normalize("NFC", value)


def is_letters_and_spaces(value: str) -> bool:
    """True if every character is a Unicode letter or whitespace.

    Turkish letters are ordinary Unicode letters, so they pass. Digits, dots and
    other punctuation make this return False.
    """
    return all(ch.isspace() or ch.isalpha() for ch in value)


def is_valid_full_name(value: str) -> bool:
    """Apply the full M2 name rule to a raw string value.

    Steps: NFC normalize, require letters/spaces only, split on whitespace,
    require at least two tokens, and require each token to have at least two
    letters.
    """
    normalized = normalize(value)
    if not is_letters_and_spaces(normalized):
        return False
    tokens = normalized.split()
    if len(tokens) < 2:
        return False
    return all(len(token) >= 2 for token in tokens)
