"""Typed scenario model for the EK-1 synthetic generator (docs/08 section 4).

A ``Scenario`` is one base semantic situation for a target rule; its ``Variant``s
are the reference-compliant and controlled-defect documents derived from the
shared valid baseline. Everything here is declarative data: a variant describes
*what to change* in the baseline document and *what a human reviewer following S1
would decide*, never how a validator behaves.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any

from app.modules.intelligence.rules.contracts import FieldObservation, ObservationState


def present(value: str) -> FieldObservation:
    """A PRESENT synthetic observation carrying a normalized test value."""
    return FieldObservation(
        field_key="synthetic", state=ObservationState.PRESENT, normalized_value=value
    )


def missing() -> FieldObservation:
    """A genuinely blank observation (ROI empty / S1 blank marker)."""
    return FieldObservation(field_key="synthetic", state=ObservationState.MISSING)


def unreadable() -> FieldObservation:
    """An observation whose value could not be read reliably."""
    return FieldObservation(field_key="synthetic", state=ObservationState.UNREADABLE)


class VariantKind(StrEnum):
    """What role a variant plays within its scenario group."""

    COMPLIANT = "COMPLIANT"  # reference-compliant document (every rule PASS)
    DEFECT = "DEFECT"  # a controlled, S1-violating defect
    BOUNDARY = "BOUNDARY"  # an edge / ambiguity case


class ExpectedOutcome(StrEnum):
    """The independent ground-truth outcome the oracle asserts for one rule.

    PASS/FAIL are binary truths with INCLUDED eligibility. AMBIGUOUS marks a
    genuine S1 ambiguity where even a human cannot assert a binary truth (Q-06):
    the oracle declines a binary label and the row is UNKNOWN eligibility, so it
    is accounted for as coverage, never scored as a right/wrong answer (docs/08
    section 8). A binary truth is never invented for such a case.
    """

    PASS = "PASS"
    FAIL = "FAIL"
    AMBIGUOUS = "AMBIGUOUS"


@dataclass(frozen=True)
class Variant:
    """One generated document within a scenario group.

    ``overrides`` are applied to the shared valid baseline with
    ``dataclasses.replace`` (every key is an ``Ek1Document`` field name).
    ``label_deltas`` names only the rules whose ground truth differs from the
    all-PASS baseline; every unlisted K rule is expected PASS.
    """

    variant_id: str
    kind: VariantKind
    # Keys are Ek1Document field names; values match that field's type. Most are
    # FieldObservation, but a variant may also override non-observation fields:
    # ``context`` (PinnedContext), ``calendar`` (CalendarSnapshot), ``org_phones``
    # (a sequence) and the stamp-evidence fields. Typed Any so unpacking into
    # ``dataclasses.replace`` does not collide with those field types under the
    # mypy dataclasses plugin; fill-in will revisit a TypedDict(total=False)
    # for static safety (ADR-0003).
    overrides: Mapping[str, Any] = field(default_factory=dict)
    label_deltas: Mapping[str, ExpectedOutcome] = field(default_factory=dict)


@dataclass(frozen=True)
class Scenario:
    """A base scenario: one origin group targeting one S1 rule."""

    scenario_code: str
    target_rule: str
    origin_group_id: str
    variants: tuple[Variant, ...]
