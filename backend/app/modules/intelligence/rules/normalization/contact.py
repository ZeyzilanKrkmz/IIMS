"""E-mail and phone normalization for BR-EK1-004 (docs/07 section 6).

E-mail: outer whitespace trimmed, no internal whitespace, exactly one ``@``,
non-empty local part, at least one dot in the domain. This is an S1 shape check,
not full RFC validation and not a deliverability check; no extra domain-structure
reject rules are invented (those are Q-06, docs/07 section 6).

Phone: separators removed, a single trunk prefix (+90 / 90 / 0) stripped at most
once under strict length conditions. Student mobile must be 10 ASCII digits
starting with 5 (no 444 service numbers, no landline). Ambiguous input returns
None rather than being coerced.
"""

from __future__ import annotations

# Characters removed before phone parsing (spaces, tab, hyphen, parentheses).
_PHONE_SEPARATORS = str.maketrans("", "", " \t-()")


def _is_ascii_digits(text: str) -> bool:
    """True if ``text`` is non-empty and all ASCII digits (0-9 only)."""
    return len(text) > 0 and text.isascii() and text.isdigit()


def normalize_email(value: str) -> str | None:
    """Return the trimmed e-mail if it matches the S1 shape, else None."""
    candidate = value.strip()
    if any(ch.isspace() for ch in candidate):
        return None
    if candidate.count("@") != 1:
        return None
    local, _, domain = candidate.partition("@")
    if not local:
        return None
    if "." not in domain:
        return None
    return candidate


def normalize_phone_core(value: str) -> str | None:
    """Return a 10 ASCII digit national core, stripping one trunk prefix.

    Returns None for anything that does not resolve unambiguously to 10 digits.
    The trunk prefix is removed at most once and only under the exact length
    conditions from S1, so two different numbers are never merged.
    """
    cleaned = value.translate(_PHONE_SEPARATORS)

    if cleaned.startswith("+90"):
        rest = cleaned[3:]
        return rest if _is_ascii_digits(rest) and len(rest) == 10 else None
    if cleaned.startswith("90") and len(cleaned) == 12 and _is_ascii_digits(cleaned):
        return cleaned[2:]
    if cleaned.startswith("0") and len(cleaned) == 11 and _is_ascii_digits(cleaned):
        return cleaned[1:]
    if len(cleaned) == 10 and _is_ascii_digits(cleaned):
        return cleaned
    return None


def normalize_mobile(value: str) -> str | None:
    """Return the 10-digit mobile core if valid (10 digits, first digit 5)."""
    core = normalize_phone_core(value)
    if core is None:
        return None
    return core if core[0] == "5" else None
