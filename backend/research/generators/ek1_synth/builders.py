"""Build synthetic ``Ek1Document`` instances from the scenario model (docs/08 4).

A document is built from a per-group ``BaselineProfile`` (fabricated, S1-valid,
no real PII) and then has the variant's typed field overrides applied. The date
window and flags are fixed-valid here and are NOT part of the profile (ADR-0003):
varying them safely needs calendar-derived windows and is deferred.
"""

from __future__ import annotations

import dataclasses
import datetime

from app.modules.intelligence.rules.audit.document import Ek1Document
from app.modules.intelligence.rules.calendars.snapshot import S1_CALENDAR
from app.modules.intelligence.rules.contracts import PinnedContext

from .model import Variant, present
from .profiles import BaselineProfile


def valid_baseline(profile: BaselineProfile) -> Ek1Document:
    """A fully S1-compliant synthetic EK-1 for one group: every K rule should PASS.

    Identity/organisation fields come from the group's profile; the date window,
    flags, pinned context and calendar are fixed-valid (ADR-0003).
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
        start_date=present("03.08.2026"),
        end_date=present("28.08.2026"),
        saturday_flag=present("H"),
        paid_flag=present("E"),
        supervisor_name=present(profile.supervisor_name),
        supervisor_title=present(profile.supervisor_title),
        supervisor_email=present(profile.supervisor_email),
        supervisor_phone=present(profile.supervisor_phone),
        approval_date=present("14.07.2026"),
        declared_days=present("20"),
        context=PinnedContext(evaluation_year=2026, uploaded_date=datetime.date(2026, 7, 14)),
        calendar=S1_CALENDAR,
        org_phones=(present(profile.org_phone),),
    )


def build_document(variant: Variant, profile: BaselineProfile) -> Ek1Document:
    """Apply a variant's typed field overrides to its group's valid baseline."""
    return dataclasses.replace(valid_baseline(profile), **variant.overrides)
