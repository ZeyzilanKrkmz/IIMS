"""Identity-number normalization for M3 (docs/07 section 6 and 6.1).

Core: 11 ASCII digits, first digit non-zero. The two check digits follow the
published algorithm. An explicit, allowlisted nationality suffix (for example
``/ T.C.`` or ``Türk``, named by S1) may trail the digits and is split off;
any other punctuation is NOT stripped, so it stays invalid. This does not
verify a real person, population record or citizenship.
"""

from __future__ import annotations

import re

_CORE_RE: re.Pattern[str] = re.compile(r"[1-9][0-9]{10}")

# Explicit nationality suffixes named by S1 (docs/07 section 7, M3). Matched
# case-insensitively at the end, after optional separators.
_NATIONALITY_SUFFIXES: tuple[str, ...] = ("T.C.", "TC", "TÜRK", "TURK")


def is_well_formed(core: str) -> bool:
    """True if ``core`` is 11 ASCII digits with a non-zero first digit."""
    return _CORE_RE.fullmatch(core) is not None


def checksum_valid(core: str) -> bool:
    """True if ``core`` is well-formed and both check digits are consistent."""
    if not is_well_formed(core):
        return False
    digits = [int(char) for char in core]
    tenth = (7 * sum(digits[0:9:2]) - sum(digits[1:8:2])) % 10
    eleventh = sum(digits[:10]) % 10
    return digits[9] == tenth and digits[10] == eleventh


def parse_core(value: str) -> str | None:
    """Strip one explicit nationality suffix and return the core candidate.

    Returns None only when nothing remains. The returned string is not
    guaranteed to be valid; :func:`is_well_formed` / :func:`checksum_valid`
    decide that.
    """
    candidate = value.strip()
    for suffix in _NATIONALITY_SUFFIXES:
        pattern = re.compile(r"[\s/]*" + re.escape(suffix) + r"\s*$", re.IGNORECASE)
        match = pattern.search(candidate)
        if match:
            candidate = candidate[: match.start()].strip()
            break
    return candidate or None


def starts_with_foreigner_prefix(core: str) -> bool:
    """True if the core uses the 99 prefix that requires a nationality field."""
    return core.startswith("99")
