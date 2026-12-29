"""Date normalization for M12 (docs/07 section 6 ``date`` helper).

Accepted forms: D.M.YYYY, D/M/YYYY, D-M-YYYY, and ``D <Turkish month> YYYY`` with
a four-digit year. Strict day-month order. The value must be a real Gregorian
date (31.02 and 29.02 in a non-leap year are rejected). Parsing returns None for
anything that is not an accepted, real date; the calling validator decides how
that maps to a disposition.
"""

from __future__ import annotations

import datetime

# Turkish full month names, full accents, in calendar order (1..12).
_MONTHS_TR: dict[str, int] = {
    "ocak": 1,
    "şubat": 2,
    "mart": 3,
    "nisan": 4,
    "mayıs": 5,
    "haziran": 6,
    "temmuz": 7,
    "ağustos": 8,
    "eylül": 9,
    "ekim": 10,
    "kasım": 11,
    "aralık": 12,
}


def _build(day_text: str, month: int, year_text: str) -> datetime.date | None:
    if not (day_text.isascii() and day_text.isdigit()):
        return None
    if not (year_text.isascii() and year_text.isdigit() and len(year_text) == 4):
        return None
    try:
        return datetime.date(int(year_text), month, int(day_text))
    except ValueError:
        return None


def _parse_numeric(value: str) -> datetime.date | None:
    for separator in (".", "/", "-"):
        if separator in value:
            parts = value.split(separator)
            if len(parts) != 3:
                return None
            day_text, month_text, year_text = (p.strip() for p in parts)
            if not (month_text.isascii() and month_text.isdigit()):
                return None
            return _build(day_text, int(month_text), year_text)
    return None


def _parse_named_month(value: str) -> datetime.date | None:
    parts = value.split()
    if len(parts) != 3:
        return None
    day_text, month_name, year_text = parts
    month = _MONTHS_TR.get(month_name.casefold())
    if month is None:
        return None
    return _build(day_text, month, year_text)


def parse_date(value: str) -> datetime.date | None:
    """Return a real ``datetime.date`` for an accepted spelling, else None."""
    candidate = value.strip()
    if not candidate:
        return None
    named = _parse_named_month(candidate)
    if named is not None:
        return named
    return _parse_numeric(candidate)
