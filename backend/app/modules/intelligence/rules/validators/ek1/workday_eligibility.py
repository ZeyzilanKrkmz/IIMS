"""BR-EK1-026 (M26) - workday eligibility validator. Pure function, mode K.

S1 (docs/07 section 8.3): the internship must declare 20 days, fall inside the
eligible academic window for its year, and count exactly 20 inclusive workdays
under the pinned calendar (Sundays always off; Saturdays per the M13 flag; full
holidays off). Composition is AND with a deterministic FAIL priority: a known
declared-days mismatch, then an academic-window violation, then a workday count
that is not 20. Missing coverage or unresolved inputs go to review, never a
guessed pass, and no working day is invented (calendar coverage gaps raise).
"""

from __future__ import annotations

import datetime

from ... import reasons
from ...calendars.snapshot import CalendarCoverageUnknown, CalendarSnapshot, count_workdays
from ...contracts import (
    FieldObservation,
    ObservationState,
    RuleCandidate,
    collect_evidence_ids,
    k_fail,
    k_pass,
    k_review,
)
from ...normalization import dates as date_norm
from ...normalization import flags as flag_norm

RULE_CODE: str = "BR-EK1-026"
VALIDATOR_KEY: str = "ek1.workday_eligibility.v1"

_REQUIRED_DAYS: int = 20

# Declared-days classification outcomes.
_DECLARED_OK = "OK"
_DECLARED_OTHER = "OTHER"
_DECLARED_UNKNOWN = "UNKNOWN"


def _classify_declared(observation: FieldObservation) -> str:
    if observation.state is not ObservationState.PRESENT:
        return _DECLARED_UNKNOWN  # blank/unreadable: cannot confirm, do not invent FAIL
    value = (observation.normalized_value or "").strip()
    if value == str(_REQUIRED_DAYS):
        return _DECLARED_OK
    if value.isascii() and value.isdigit():
        return _DECLARED_OTHER  # a known different count
    return _DECLARED_UNKNOWN  # ambiguous text


def _valid_date(observation: FieldObservation) -> datetime.date | None:
    if observation.state is not ObservationState.PRESENT:
        return None
    return date_norm.parse_date(observation.normalized_value or "")


def _saturday_included(observation: FieldObservation) -> bool | None:
    """Return True/False for a resolvable Saturday flag, else None (unresolved)."""
    if observation.state is not ObservationState.PRESENT:
        return None
    parsed = flag_norm.parse_eh(observation.normalized_value or "")
    if parsed is None:
        return None
    return parsed == flag_norm.YES


def evaluate(
    declared_days_observation: FieldObservation,
    start_observation: FieldObservation,
    end_observation: FieldObservation,
    saturday_observation: FieldObservation,
    calendar: CalendarSnapshot,
) -> RuleCandidate:
    """Evaluate the workday-eligibility predicate into one K candidate."""
    evidence = collect_evidence_ids(
        declared_days_observation,
        start_observation,
        end_observation,
        saturday_observation,
    )

    declared = _classify_declared(declared_days_observation)
    if declared == _DECLARED_OTHER:  # independent, highest-priority FAIL
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.DECLARED_DAYS_INVALID, evidence)

    start_date = _valid_date(start_observation)
    end_date = _valid_date(end_observation)
    if start_date is None or end_date is None or start_date >= end_date:
        # Date order / validity is M12's decided call; here it is a dependency gap.
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.DEPENDENCY_UNRESOLVED, evidence)

    window = calendar.window_for(start_date.year)
    if window is None:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.CALENDAR_UNKNOWN, evidence)
    if start_date < window.eligible_start:  # known lower-bound violation wins
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.OUTSIDE_ACADEMIC_WINDOW, evidence)
    if window.eligible_end is None:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.CALENDAR_UNKNOWN, evidence)
    if end_date > window.eligible_end:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.OUTSIDE_ACADEMIC_WINDOW, evidence)

    saturday = _saturday_included(saturday_observation)
    if saturday is None:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.DEPENDENCY_UNRESOLVED, evidence)

    try:
        worked = count_workdays(start_date, end_date, saturday, calendar)
    except CalendarCoverageUnknown:
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.CALENDAR_UNKNOWN, evidence)

    if worked != _REQUIRED_DAYS:
        return k_fail(RULE_CODE, VALIDATOR_KEY, reasons.WORKDAYS_NOT_20, evidence)

    if declared == _DECLARED_UNKNOWN:  # everything else holds but 20 is unconfirmed
        return k_review(RULE_CODE, VALIDATOR_KEY, reasons.DEPENDENCY_UNRESOLVED, evidence)

    return k_pass(RULE_CODE, VALIDATOR_KEY, evidence)
