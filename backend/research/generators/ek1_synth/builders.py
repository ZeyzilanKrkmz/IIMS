"""Build synthetic ``Ek1Document`` instances from the scenario model (docs/08 4).

A document is built from a per-group ``BaselineProfile`` (fabricated, S1-valid,
no real PII) and a per-group ``DateWindow`` (one of the hand-verified valid
internship windows), then has the variant's typed field overrides applied. Only
the saturday/paid flags remain fixed-valid here.
"""

from __future__ import annotations

import dataclasses

from app.modules.intelligence.rules.audit.document import Ek1Document
from app.modules.intelligence.rules.calendars.snapshot import S1_CALENDAR
from app.modules.intelligence.rules.contracts import PinnedContext

from .model import Variant, present
from .profiles import BaselineProfile, DateWindow


def valid_baseline(profile: BaselineProfile, window: DateWindow) -> Ek1Document:
    """A fully S1-compliant synthetic EK-1 for one group: every K rule should PASS.

    Identity/organisation fields come from the group's profile and the internship
    dates from its window; the flags, pinned context and calendar are fixed-valid.
    """
    return Ek1Document(
        student_number=present(profile.student_number),
        student_name=present(profile.student_name),
        identity_number=present(profile.identity_number),
        student_email=present(profile.student_email),
        student_mobile=present(profile.student_mobile),
        org_name=present(profile.org_name),
        org_field=present(profile.org_field),
        org_email=present(profile.org_email),
        foreign_flag=present("H"),
        start_date=present(window.start_text),
        end_date=present(window.end_text),
        saturday_flag=present("H"),
        paid_flag=present("E"),
        supervisor_name=present(profile.supervisor_name),
        supervisor_title=present(profile.supervisor_title),
        supervisor_email=present(profile.supervisor_email),
        supervisor_phone=present(profile.supervisor_phone),
        approval_date=present(window.approval_text),
        declared_days=present("20"),
        context=PinnedContext(evaluation_year=2026, uploaded_date=window.uploaded_date),
        calendar=S1_CALENDAR,
        org_phones=(present(profile.org_phone),),
    )


def build_document(variant: Variant, profile: BaselineProfile, window: DateWindow) -> Ek1Document:
    """Apply a variant's typed field overrides to its group's valid baseline."""
    return dataclasses.replace(valid_baseline(profile, window), **variant.overrides)
