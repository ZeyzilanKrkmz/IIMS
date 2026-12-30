"""Scenario catalogue for the EK-1 synthetic generator (docs/08 section 4.2).

Observation-layer coverage for all 18 deterministic K rules, enriched with several
controlled variants per rule so each rule exercises its distinct outcomes: FAIL by
missing / format / invalid-value / checksum, and genuine S1 ambiguity (AMBIGUOUS).

Every variant is hand-authored S1 ground truth, independent of any validator; the
EV-T05 self-check re-runs the real validators to confirm agreement and to catch an
unintended second defect. Coupling is labelled honestly:
- A blank contact field with no stamp is a conservative REVIEW, not a decided FAIL
  (docs/07 section 8.1), so M7/M8/M17/M18 fail through a PRESENT-but-invalid value
  and their blank case is an AMBIGUOUS boundary.
- The date family is coupled: reversed/equal/invalid dates (M12) and a blank/invalid
  Saturday flag (M13) make M26 undecidable; an invalid date also makes M21's notice
  check undecidable. Those scenarios label the knocked-out rules AMBIGUOUS.
- M21 and M26 are failed through their own isolated fields (approval date /
  declared days) so they also have clean, single-rule FAIL evidence.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from .model import ExpectedOutcome, Scenario, Variant, VariantKind, missing, present, unreadable

_FAIL = ExpectedOutcome.FAIL
_AMB = ExpectedOutcome.AMBIGUOUS
_DEFECT = VariantKind.DEFECT
_BOUNDARY = VariantKind.BOUNDARY


def _v(
    variant_id: str,
    kind: VariantKind,
    overrides: Mapping[str, Any],
    deltas: Mapping[str, ExpectedOutcome],
) -> Variant:
    return Variant(variant_id=variant_id, kind=kind, overrides=overrides, label_deltas=deltas)


def _scn(code: str, target: str, group: str, *variants: Variant) -> Scenario:
    return Scenario(
        scenario_code=code, target_rule=target, origin_group_id=group, variants=variants
    )


# The reference-compliant anchor: one all-PASS document gives each rule its PASS
# evidence, so no duplicate compliant document is minted per group (docs/08 5).
_ANCHOR = _scn("SC-000", "", "G000", _v("G000-compliant", VariantKind.COMPLIANT, {}, {}))

# --- Student block (M1-M4) ---
_M1 = _scn(
    "SC-001",
    "BR-EK1-001",
    "G001",
    _v("G001-blank", _DEFECT, {"student_number": missing()}, {"BR-EK1-001": _FAIL}),
    _v("G001-bad-format", _DEFECT, {"student_number": present("123")}, {"BR-EK1-001": _FAIL}),
    _v(
        "G001-year-out", _DEFECT, {"student_number": present("201013709001")}, {"BR-EK1-001": _FAIL}
    ),
)
_M2 = _scn(
    "SC-002",
    "BR-EK1-002",
    "G002",
    _v("G002-single-word", _DEFECT, {"student_name": present("Ayşe")}, {"BR-EK1-002": _FAIL}),
    _v("G002-blank", _DEFECT, {"student_name": missing()}, {"BR-EK1-002": _FAIL}),
    _v("G002-digit", _DEFECT, {"student_name": present("Ahmet2 Yılmaz")}, {"BR-EK1-002": _FAIL}),
)
_M3 = _scn(
    "SC-003",
    "BR-EK1-003",
    "G003",
    _v("G003-blank", _DEFECT, {"identity_number": missing()}, {"BR-EK1-003": _FAIL}),
    _v("G003-bad-format", _DEFECT, {"identity_number": present("123")}, {"BR-EK1-003": _FAIL}),
    _v(
        "G003-bad-checksum",
        _DEFECT,
        {"identity_number": present("10000000147")},
        {"BR-EK1-003": _FAIL},
    ),
    # 99 foreigner prefix (checksum-valid) with no nationality field -> FAIL.
    _v(
        "G003-99-no-nationality",
        _DEFECT,
        {"identity_number": present("99000000042")},
        {"BR-EK1-003": _FAIL},
    ),
)
_M4 = _scn(
    "SC-004",
    "BR-EK1-004",
    "G004",
    _v("G004-blank-email", _DEFECT, {"student_email": missing()}, {"BR-EK1-004": _FAIL}),
    _v("G004-blank-mobile", _DEFECT, {"student_mobile": missing()}, {"BR-EK1-004": _FAIL}),
    _v("G004-bad-email", _DEFECT, {"student_email": present("gecersiz")}, {"BR-EK1-004": _FAIL}),
    _v("G004-unreadable-email", _BOUNDARY, {"student_email": unreadable()}, {"BR-EK1-004": _AMB}),
)

# --- Organisation block (M5-M8) ---
_M5 = _scn(
    "SC-005",
    "BR-EK1-005",
    "G005",
    _v("G005-blank", _DEFECT, {"org_name": missing()}, {"BR-EK1-005": _FAIL}),
    _v("G005-unreadable", _BOUNDARY, {"org_name": unreadable()}, {"BR-EK1-005": _AMB}),
)
_M6 = _scn(
    "SC-006",
    "BR-EK1-006",
    "G006",
    _v("G006-blank", _DEFECT, {"org_field": missing()}, {"BR-EK1-006": _FAIL}),
    _v("G006-unreadable", _BOUNDARY, {"org_field": unreadable()}, {"BR-EK1-006": _AMB}),
)
_M7 = _scn(
    "SC-007",
    "BR-EK1-007",
    "G007",
    _v("G007-invalid", _DEFECT, {"org_phones": (present("gecersiz-tel"),)}, {"BR-EK1-007": _FAIL}),
    # Blank company phone with no stamp -> conservative REVIEW (not FAIL).
    _v("G007-blank-no-stamp", _BOUNDARY, {"org_phones": ()}, {"BR-EK1-007": _AMB}),
)
_M8 = _scn(
    "SC-008",
    "BR-EK1-008",
    "G008",
    _v("G008-invalid", _DEFECT, {"org_email": present("gecersiz-eposta")}, {"BR-EK1-008": _FAIL}),
    _v("G008-blank-no-stamp", _BOUNDARY, {"org_email": missing()}, {"BR-EK1-008": _AMB}),
)

# --- Internship block (M11-M14) ---
_M11 = _scn(
    "SC-011",
    "BR-EK1-011",
    "G011",
    _v("G011-blank", _DEFECT, {"foreign_flag": missing()}, {"BR-EK1-011": _FAIL}),
    _v("G011-invalid", _DEFECT, {"foreign_flag": present("X")}, {"BR-EK1-011": _FAIL}),
)
# M12 date order: coupled with M26 (and M21 when a date is unparseable).
_M12 = _scn(
    "SC-012",
    "BR-EK1-012",
    "G012",
    _v(
        "G012-reversed",
        _DEFECT,
        {"start_date": present("28.08.2026"), "end_date": present("03.08.2026")},
        {"BR-EK1-012": _FAIL, "BR-EK1-026": _AMB},
    ),
    _v(
        "G012-equal",
        _DEFECT,
        {"start_date": present("03.08.2026"), "end_date": present("03.08.2026")},
        {"BR-EK1-012": _FAIL, "BR-EK1-026": _AMB},
    ),
    # Invalid start date knocks out M12 (FAIL), and M21/M26 lose a usable start.
    _v(
        "G012-invalid-start",
        _DEFECT,
        {"start_date": present("32.08.2026")},
        {"BR-EK1-012": _FAIL, "BR-EK1-021": _AMB, "BR-EK1-026": _AMB},
    ),
)
# M13 Saturday flag: any unresolved flag also makes M26 undecidable.
_M13 = _scn(
    "SC-013",
    "BR-EK1-013",
    "G013",
    _v(
        "G013-blank",
        _DEFECT,
        {"saturday_flag": missing()},
        {"BR-EK1-013": _FAIL, "BR-EK1-026": _AMB},
    ),
    _v(
        "G013-invalid",
        _DEFECT,
        {"saturday_flag": present("X")},
        {"BR-EK1-013": _FAIL, "BR-EK1-026": _AMB},
    ),
)
_M14 = _scn(
    "SC-014",
    "BR-EK1-014",
    "G014",
    _v("G014-blank", _DEFECT, {"paid_flag": missing()}, {"BR-EK1-014": _FAIL}),
    _v("G014-invalid", _DEFECT, {"paid_flag": present("X")}, {"BR-EK1-014": _FAIL}),
)

# --- Supervisor block (M15-M18) ---
_M15 = _scn(
    "SC-015",
    "BR-EK1-015",
    "G015",
    _v("G015-blank", _DEFECT, {"supervisor_name": missing()}, {"BR-EK1-015": _FAIL}),
    _v("G015-single-name", _DEFECT, {"supervisor_name": present("Ahmet")}, {"BR-EK1-015": _FAIL}),
    # Unreadable value and an unknown dotted title are both genuine Q-06 ambiguity.
    _v("G015-unreadable", _BOUNDARY, {"supervisor_name": unreadable()}, {"BR-EK1-015": _AMB}),
    _v(
        "G015-unknown-title",
        _BOUNDARY,
        {"supervisor_name": present("Prof. Ahmet Yılmaz")},
        {"BR-EK1-015": _AMB},
    ),
)
_M16 = _scn(
    "SC-016",
    "BR-EK1-016",
    "G016",
    _v("G016-blank", _DEFECT, {"supervisor_title": missing()}, {"BR-EK1-016": _FAIL}),
    _v("G016-unreadable", _BOUNDARY, {"supervisor_title": unreadable()}, {"BR-EK1-016": _AMB}),
)
_M17 = _scn(
    "SC-017",
    "BR-EK1-017",
    "G017",
    _v("G017-invalid", _DEFECT, {"supervisor_email": present("gecersiz")}, {"BR-EK1-017": _FAIL}),
    _v("G017-blank-no-stamp", _BOUNDARY, {"supervisor_email": missing()}, {"BR-EK1-017": _AMB}),
)
_M18 = _scn(
    "SC-018",
    "BR-EK1-018",
    "G018",
    _v(
        "G018-invalid",
        _DEFECT,
        {"supervisor_phone": present("gecersiz-tel")},
        {"BR-EK1-018": _FAIL},
    ),
    _v("G018-blank-no-stamp", _BOUNDARY, {"supervisor_phone": missing()}, {"BR-EK1-018": _AMB}),
)

# --- Timing / workday block (M21, M26) ---
_M21 = _scn(
    "SC-021",
    "BR-EK1-021",
    "G021",
    _v(
        "G021-approval-after-upload",
        _DEFECT,
        {"approval_date": present("15.07.2026")},
        {"BR-EK1-021": _FAIL},
    ),
    _v("G021-approval-blank", _DEFECT, {"approval_date": missing()}, {"BR-EK1-021": _FAIL}),
    _v(
        "G021-approval-invalid",
        _DEFECT,
        {"approval_date": present("32.13.2026")},
        {"BR-EK1-021": _FAIL},
    ),
)
_M26 = _scn(
    "SC-026",
    "BR-EK1-026",
    "G026",
    _v("G026-declared-25", _DEFECT, {"declared_days": present("25")}, {"BR-EK1-026": _FAIL}),
    _v("G026-declared-19", _DEFECT, {"declared_days": present("19")}, {"BR-EK1-026": _FAIL}),
    _v(
        "G026-declared-unreadable", _BOUNDARY, {"declared_days": unreadable()}, {"BR-EK1-026": _AMB}
    ),
)

SCENARIOS: tuple[Scenario, ...] = (
    _ANCHOR,
    _M1,
    _M2,
    _M3,
    _M4,
    _M5,
    _M6,
    _M7,
    _M8,
    _M11,
    _M12,
    _M13,
    _M14,
    _M15,
    _M16,
    _M17,
    _M18,
    _M21,
    _M26,
)
