"""Typed EK-1 observation set consumed by the K audit pipeline.

This is the MOCK extractor's output contract (docs/08: P-MOCK, development only,
excluded from model metrics). It is NOT a PDF/OCR extraction spec: each field is
an already-typed observation that maps 1:1 to a validator input, carries no real
PII, and makes no claim about how the value was read from a document.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass

from ..calendars.snapshot import CalendarSnapshot
from ..contracts import FieldObservation, PinnedContext, StampContactEvidence


@dataclass(frozen=True)
class Ek1Document:
    """All typed observations for one EK-1 revision (mock extraction output)."""

    # Student block (M1-M4).
    student_number: FieldObservation
    student_name: FieldObservation
    identity_number: FieldObservation
    student_email: FieldObservation
    student_mobile: FieldObservation
    # Organisation block (M5-M8).
    org_name: FieldObservation
    org_field: FieldObservation
    org_email: FieldObservation
    # Internship block (M11-M14).
    foreign_flag: FieldObservation
    start_date: FieldObservation
    end_date: FieldObservation
    saturday_flag: FieldObservation
    paid_flag: FieldObservation
    # Supervisor block (M15-M18).
    supervisor_name: FieldObservation
    supervisor_title: FieldObservation
    supervisor_email: FieldObservation
    supervisor_phone: FieldObservation
    # Timing / workday block (M21, M26).
    approval_date: FieldObservation
    declared_days: FieldObservation
    # Pinned evaluation context and calendar.
    context: PinnedContext
    calendar: CalendarSnapshot
    # Optional observations / stamp evidence (default to absent).
    nationality: FieldObservation | None = None
    org_phones: Sequence[FieldObservation] = ()
    org_phone_stamp: StampContactEvidence | None = None
    org_email_stamp: StampContactEvidence | None = None
    supervisor_email_stamp: StampContactEvidence | None = None
    supervisor_phone_stamp: StampContactEvidence | None = None
