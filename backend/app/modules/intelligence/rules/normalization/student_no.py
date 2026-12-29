"""Student-number normalization for BR-EK1-001 (docs/07 section 6).

S1 criterion: 12 ASCII digits in the fixed pattern YYYY13709NNN. The value is
handled as a string throughout; no integer conversion of the whole number is
done, so leading zeros and the exact raw digits are never lost.
"""

from __future__ import annotations

import re

# ASCII-only digits (not \d, which also matches other Unicode digit scripts).
_STUDENT_NO_RE: re.Pattern[str] = re.compile(r"[0-9]{4}13709[0-9]{3}")


def is_well_formed(value: str) -> bool:
    """True if ``value`` is exactly 12 ASCII digits matching YYYY13709NNN."""
    return _STUDENT_NO_RE.fullmatch(value) is not None


def entry_year(value: str) -> int:
    """Return the 4-digit entry year as an int.

    Precondition: ``value`` is well-formed (call :func:`is_well_formed` first).
    Only the leading four characters are parsed; the full number is never cast.
    """
    if not is_well_formed(value):
        raise ValueError("entry_year requires a well-formed student number")
    return int(value[:4])
