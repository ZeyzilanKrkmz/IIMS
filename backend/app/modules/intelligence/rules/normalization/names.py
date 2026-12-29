"""Student name normalization for BR-EK1-002 (docs/07 section 6 ``name_base``).

S1 criterion: non-empty; only letters (Turkish included) and spaces; at least
two words; each word at least two letters. Unlike M15 (supervisor name), M2 does
not accept a dotted single-letter abbreviation (docs/07 section 6.2). Punctuation
and digits are never stripped to rescue an invalid value.
"""

from __future__ import annotations

import unicodedata
from typing import Literal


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


# --- BR-EK1-015 (M15) supervisor name grammar (docs/07 section 6.2) ---
#
# M15 extends the M2 name rule with titles: leading title tokens are stripped and
# the remaining name part must have at least two tokens. Unlike M2, a dotted
# single-letter abbreviation (for example "H." in "H. Alper Yilmaz") is accepted.
# Only the S1-confirmed titles are allowlisted; a comprehensive Turkish title list
# is Q-06 (after approval). Ambiguous cases (an unknown dotted title, an
# apostrophe/hyphen name) are routed to REVIEW rather than being auto-failed or
# auto-stripped; clear violations (digits, title-only, a single name) are INVALID.

SupervisorNameVerdict = Literal["VALID", "INVALID", "REVIEW"]

# S1 examples only (docs/07 section 6.2). More titles only after instructor approval.
_TITLE_ALLOWLIST: frozenset[str] = frozenset({"doç.", "dr."})

# Apostrophe / hyphen: name-like but a Q-06 edge case; verify with instructor.
_AMBIGUOUS_NAME_PUNCT: str = "'-"


def _is_letters(token: str) -> bool:
    """True if ``token`` is non-empty and every character is a Unicode letter."""
    return len(token) > 0 and all(ch.isalpha() for ch in token)


def _is_name_token(token: str) -> bool:
    """A valid M15 name token: letters (>=2) or a dotted single letter (``X.``)."""
    if _is_letters(token) and len(token) >= 2:
        return True
    return len(token) == 2 and token[1] == "." and token[0].isalpha()


def _looks_like_unknown_title(token: str) -> bool:
    """True if ``token`` is a dotted multi-letter abbreviation (an unknown title)."""
    if not token.endswith("."):
        return False
    core = token[:-1]
    return len(core) >= 2 and _is_letters(core)


def _is_ambiguous_name_token(token: str) -> bool:
    """True if ``token`` is a letter core carrying an apostrophe/hyphen (Q-06)."""
    if not any(ch in _AMBIGUOUS_NAME_PUNCT for ch in token):
        return False
    core = "".join(ch for ch in token if ch not in _AMBIGUOUS_NAME_PUNCT)
    return _is_letters(core)


def classify_supervisor_name(value: str) -> SupervisorNameVerdict:
    """Classify a supervisor-name value into VALID / INVALID / REVIEW (M15).

    Decision order (docs/07 section 6.2): a digit anywhere is INVALID; leading
    allowlisted titles are stripped; title-only is INVALID; an unknown dotted
    title or an apostrophe/hyphen name is REVIEW; two or more clean name tokens
    are VALID; anything else (for example a single name) is INVALID.
    """
    tokens = normalize(value).split()
    if not tokens:
        return "INVALID"
    if any(any(ch.isdigit() for ch in token) for token in tokens):
        return "INVALID"

    index = 0
    while index < len(tokens) and tokens[index].casefold() in _TITLE_ALLOWLIST:
        index += 1
    remaining = tokens[index:]

    if not remaining:
        return "INVALID"  # title only, no name
    if any(
        _looks_like_unknown_title(token) and token.casefold() not in _TITLE_ALLOWLIST
        for token in remaining
    ):
        return "REVIEW"
    if any(_is_ambiguous_name_token(token) for token in remaining):
        return "REVIEW"
    if len(remaining) >= 2 and all(_is_name_token(token) for token in remaining):
        return "VALID"
    return "INVALID"
