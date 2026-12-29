"""E/H (yes-no) flag normalization for M11 / M13 / M14 (docs/07 section 6).

S1 accepts exactly ``E``, ``H``, ``Evet`` or ``Hayır`` and maps them to YES / NO.
Case-folding, marked checkboxes and multi-mark handling are Q-06, so they are
deliberately NOT accepted here; an empty field is MISSING (handled by state).
"""

from __future__ import annotations

YES: str = "YES"
NO: str = "NO"

# Exact source spellings, full Turkish accents. Outer whitespace is trimmed.
_YES_TOKENS: frozenset[str] = frozenset({"E", "Evet"})
_NO_TOKENS: frozenset[str] = frozenset({"H", "Hayır"})


def parse_eh(value: str) -> str | None:
    """Return YES / NO for an exact E/H spelling, else None (invalid)."""
    token = value.strip()
    if token in _YES_TOKENS:
        return YES
    if token in _NO_TOKENS:
        return NO
    return None
