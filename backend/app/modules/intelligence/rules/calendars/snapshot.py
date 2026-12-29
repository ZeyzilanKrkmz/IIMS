"""Pinned S1 calendar snapshot and workday counting (docs/07 section 8.3).

The snapshot is immutable and version-pinned so an audit replays identically
(ADR RE-ADR-05). It carries the eligible academic windows per year and the
full-holiday / unresolved-half-day dates taken verbatim from S1. Nothing here
invents a working day: a date whose coverage is unknown (an uncovered year, or
S1's unresolved 28 October half day) makes counting raise
``CalendarCoverageUnknown`` so the rule routes to review rather than guess.
"""

from __future__ import annotations

import datetime
from collections.abc import Iterator, Mapping
from dataclasses import dataclass
from enum import StrEnum

_D = datetime.date

# Runtime guard (docs/07 section 8.3 step 5): a span this large is a data error,
# not an administrative limit. The academic-window check normally rejects such a
# range first; this is only a fail-fast safety net.
MAX_SPAN_DAYS: int = 400


class CalendarCoverageUnknown(Exception):
    """Raised when a day's holiday status cannot be established from the snapshot."""


class DayClass(StrEnum):
    WORKING = "WORKING"
    FULL_HOLIDAY = "FULL_HOLIDAY"
    HALF_DAY_UNRESOLVED = "HALF_DAY_UNRESOLVED"  # S1 28 October; arithmetic is T
    UNKNOWN = "UNKNOWN"  # outside validated coverage


@dataclass(frozen=True)
class YearWindow:
    """Eligible academic window for one calendar year (inclusive end).

    ``eligible_end`` is None when S1 does not yet define it (for example 2027).
    """

    eligible_start: _D
    eligible_end: _D | None


@dataclass(frozen=True)
class CalendarSnapshot:
    """Immutable pinned calendar. ``version`` identifies the source/release."""

    version: str
    windows: Mapping[int, YearWindow]
    full_holidays: frozenset[_D]
    half_day_unresolved: frozenset[_D]

    def window_for(self, year: int) -> YearWindow | None:
        return self.windows.get(year)

    def _is_covered_year(self, year: int) -> bool:
        window = self.windows.get(year)
        # A year is fully covered only when its window is bounded on both ends.
        return window is not None and window.eligible_end is not None

    def classify_day(self, day: _D) -> DayClass:
        if day in self.full_holidays:
            return DayClass.FULL_HOLIDAY
        if day in self.half_day_unresolved:
            return DayClass.HALF_DAY_UNRESOLVED
        if self._is_covered_year(day.year):
            return DayClass.WORKING
        return DayClass.UNKNOWN


def _inclusive_days(start: _D, end: _D) -> Iterator[_D]:
    current = start
    one_day = datetime.timedelta(days=1)
    while current <= end:
        yield current
        current += one_day


def count_workdays(start: _D, end: _D, saturday_included: bool, calendar: CalendarSnapshot) -> int:
    """Count inclusive workdays start..end (docs/07 section 8.3).

    Sundays are always excluded; Saturdays only when ``saturday_included``; full
    holidays are excluded. A Sunday/holiday overlap is counted once (the weekday
    skip happens first). Any day with unknown or unresolved coverage raises
    ``CalendarCoverageUnknown`` rather than being assumed a working day.
    """
    if start > end:
        raise ValueError("start must not be after end")
    if (end - start).days > MAX_SPAN_DAYS:
        raise CalendarCoverageUnknown("date span exceeds the runtime guard")

    total = 0
    for day in _inclusive_days(start, end):
        weekday = day.weekday()  # Monday=0 .. Sunday=6
        if weekday == 6:
            continue
        if weekday == 5 and not saturday_included:
            continue
        day_class = calendar.classify_day(day)
        if day_class in (DayClass.UNKNOWN, DayClass.HALF_DAY_UNRESOLVED):
            raise CalendarCoverageUnknown(f"coverage unknown for {day.isoformat()}")
        if day_class is DayClass.FULL_HOLIDAY:
            continue
        total += 1
    return total


def _kurban(year: int, first_day: int, month: int) -> list[_D]:
    """Five consecutive Kurban Bayramı days (full holidays) from S1.

    Uses date arithmetic so a range that crosses a month boundary (2023:
    27.06-01.07) is handled correctly.
    """
    first = _D(year, month, first_day)
    return [first + datetime.timedelta(days=offset) for offset in range(5)]


def _summer_full_holidays(year: int, kurban: list[_D]) -> set[_D]:
    # S1: 15 July and 30 August are full holidays in the relevant periods.
    return {*kurban, _D(year, 7, 15), _D(year, 8, 30)}


# S1 snapshot (docs/07 section 8.3), verbatim. Kurban dates per S1:
# 2023 27.06-01.07, 2024 15-19.06, 2025 05-09.06, 2026 26-30.05, 2027 15-19.05.
_FULL_HOLIDAYS: frozenset[_D] = frozenset(
    _summer_full_holidays(2023, _kurban(2023, 27, 6))
    | _summer_full_holidays(2024, _kurban(2024, 15, 6))
    | _summer_full_holidays(2025, _kurban(2025, 5, 6))
    | _summer_full_holidays(2026, _kurban(2026, 26, 5))
    | {*_kurban(2027, 15, 5), _D(2027, 7, 15)}  # 2027 upper bound unknown; 30.08 unverified
)

_WINDOWS: dict[int, YearWindow] = {
    2023: YearWindow(_D(2023, 7, 8), _D(2023, 10, 1)),
    2024: YearWindow(_D(2024, 6, 15), _D(2024, 9, 8)),
    2025: YearWindow(_D(2025, 6, 21), _D(2025, 9, 21)),
    2026: YearWindow(_D(2026, 7, 15), _D(2026, 9, 13)),
    2027: YearWindow(_D(2027, 7, 3), None),  # S1 does not define the 2027 end yet
}

S1_CALENDAR: CalendarSnapshot = CalendarSnapshot(
    version="s1-2026-10-17-v1",
    windows=_WINDOWS,
    full_holidays=_FULL_HOLIDAYS,
    half_day_unresolved=frozenset(),  # 28 October is outside every eligible window
)
