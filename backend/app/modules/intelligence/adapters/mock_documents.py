"""Named synthetic MOCK documents for development (docs/03 section 9: dev-test).

These are NOT real extractions and carry no real PII: every value is synthetic
and the identity number is a checksum-valid but fabricated test value. The audit
API references these by name only until real document ingestion (the documents
bounded context) lands in a later slice.
"""

from __future__ import annotations

import dataclasses
import datetime
from collections.abc import Callable

from ..rules.audit.document import Ek1Document
from ..rules.calendars.snapshot import S1_CALENDAR
from ..rules.contracts import FieldObservation, ObservationState, PinnedContext


def _present(value: str) -> FieldObservation:
    return FieldObservation(
        field_key="mock", state=ObservationState.PRESENT, normalized_value=value
    )


def _valid_ek1() -> Ek1Document:
    """A fully S1-compliant synthetic EK-1: every K rule should PASS."""
    return Ek1Document(
        student_number=_present("202613709001"),
        student_name=_present("Ayşe Yılmaz"),
        identity_number=_present("10000000146"),
        student_email=_present("demo@example.test"),
        student_mobile=_present("5321234567"),
        org_name=_present("Test Teknoloji A.S."),
        org_field=_present("Yazilim"),
        org_email=_present("info@firma.test"),
        foreign_flag=_present("H"),
        start_date=_present("03.08.2026"),
        end_date=_present("28.08.2026"),
        saturday_flag=_present("H"),
        paid_flag=_present("E"),
        supervisor_name=_present("Doç. Dr. Hüseyin Güneş"),
        supervisor_title=_present("Daire Başkanı"),
        supervisor_email=_present("yetkili@firma.test"),
        supervisor_phone=_present("0266 123 45 67"),
        approval_date=_present("14.07.2026"),
        declared_days=_present("20"),
        context=PinnedContext(evaluation_year=2026, uploaded_date=datetime.date(2026, 7, 14)),
        calendar=S1_CALENDAR,
        org_phones=(_present("0266 123 45 67"),),
    )


def _missing_student_no() -> Ek1Document:
    """Same as the valid document but with the student number genuinely blank."""
    return dataclasses.replace(
        _valid_ek1(),
        student_number=FieldObservation(field_key="mock", state=ObservationState.MISSING),
    )


# Registry of synthetic fixtures the audit API can evaluate by name.
MOCK_DOCUMENTS: dict[str, Callable[[], Ek1Document]] = {
    "valid-ek1": _valid_ek1,
    "missing-student-no": _missing_student_no,
}


def get_mock_document(name: str) -> Ek1Document | None:
    """Build the named synthetic document, or None when the name is unknown."""
    builder = MOCK_DOCUMENTS.get(name)
    return None if builder is None else builder()
