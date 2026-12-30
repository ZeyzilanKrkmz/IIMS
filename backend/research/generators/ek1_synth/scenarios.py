"""Scenario catalogue for the EK-1 synthetic generator (docs/08 section 4.2).

Observation-layer coverage for all 18 deterministic K rules: a reference-compliant
anchor plus one controlled variant per target rule. Each variant is hand-authored
S1 ground truth (what a human reviewer following S1 would decide), independent of
any validator; the EV-T05 self-check re-runs the real validators to confirm
agreement and to catch an unintended second defect.

Isolation vs. coupling (verified against the validators):
- Most defects touch a field read by a single rule, so only the target changes.
- M7/M8/M17/M18 use a PRESENT-but-invalid value (a blank field with no stamp is a
  conservative REVIEW, not a decided FAIL; docs/07 section 8.1).
- M12 (reversed dates) and M13 (blank Saturday flag) legitimately make M26
  undecidable, so those scenarios also label M26 AMBIGUOUS. M21 and M26 themselves
  are failed through their own isolated fields (approval date / declared days).
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from .model import ExpectedOutcome, Scenario, Variant, VariantKind, missing, present, unreadable

_FAIL = ExpectedOutcome.FAIL
_AMBIGUOUS = ExpectedOutcome.AMBIGUOUS

# The reference-compliant anchor. One all-PASS document gives each rule its PASS
# evidence, so no duplicate compliant document is minted per group (docs/08 5).
_ANCHOR = Scenario(
    scenario_code="SC-000",
    target_rule="",
    origin_group_id="G000",
    variants=(Variant(variant_id="G000-compliant", kind=VariantKind.COMPLIANT),),
)


def _defect(
    code: str,
    group: str,
    variant_id: str,
    overrides: Mapping[str, Any],
    deltas: Mapping[str, ExpectedOutcome],
) -> Scenario:
    """Build a single-variant DEFECT scenario targeting one rule."""
    return Scenario(
        scenario_code=f"SC-{code[-3:]}",
        target_rule=code,
        origin_group_id=group,
        variants=(
            Variant(
                variant_id=variant_id,
                kind=VariantKind.DEFECT,
                overrides=overrides,
                label_deltas=deltas,
            ),
        ),
    )


# --- Student block (M1-M4) ---
_M1 = _defect(
    "BR-EK1-001",
    "G001",
    "G001-blank-student-no",
    {"student_number": missing()},
    {"BR-EK1-001": _FAIL},
)
_M2 = _defect(
    "BR-EK1-002",
    "G002",
    "G002-single-word-name",
    {"student_name": present("Ayşe")},
    {"BR-EK1-002": _FAIL},
)
_M3 = _defect(
    "BR-EK1-003",
    "G003",
    "G003-blank-identity",
    {"identity_number": missing()},
    {"BR-EK1-003": _FAIL},
)
_M4 = _defect(
    "BR-EK1-004",
    "G004",
    "G004-blank-email",
    {"student_email": missing()},
    {"BR-EK1-004": _FAIL},
)

# --- Organisation block (M5-M8) ---
_M5 = _defect(
    "BR-EK1-005",
    "G005",
    "G005-blank-org-name",
    {"org_name": missing()},
    {"BR-EK1-005": _FAIL},
)
_M6 = _defect(
    "BR-EK1-006",
    "G006",
    "G006-blank-org-field",
    {"org_field": missing()},
    {"BR-EK1-006": _FAIL},
)
_M7 = _defect(
    "BR-EK1-007",
    "G007",
    "G007-invalid-org-phone",
    {"org_phones": (present("gecersiz-tel"),)},
    {"BR-EK1-007": _FAIL},
)
_M8 = _defect(
    "BR-EK1-008",
    "G008",
    "G008-invalid-org-email",
    {"org_email": present("gecersiz-eposta")},
    {"BR-EK1-008": _FAIL},
)

# --- Internship block (M11-M14) ---
_M11 = _defect(
    "BR-EK1-011",
    "G011",
    "G011-blank-foreign-flag",
    {"foreign_flag": missing()},
    {"BR-EK1-011": _FAIL},
)
# M12 reversed dates: M12 FAIL; M26 becomes undecidable (dates not ordered).
_M12 = _defect(
    "BR-EK1-012",
    "G012",
    "G012-reversed-dates",
    {"start_date": present("28.08.2026"), "end_date": present("03.08.2026")},
    {"BR-EK1-012": _FAIL, "BR-EK1-026": _AMBIGUOUS},
)
# M13 blank Saturday flag: M13 FAIL; M26 cannot resolve the Saturday policy.
_M13 = _defect(
    "BR-EK1-013",
    "G013",
    "G013-blank-saturday-flag",
    {"saturday_flag": missing()},
    {"BR-EK1-013": _FAIL, "BR-EK1-026": _AMBIGUOUS},
)
_M14 = _defect(
    "BR-EK1-014",
    "G014",
    "G014-blank-paid-flag",
    {"paid_flag": missing()},
    {"BR-EK1-014": _FAIL},
)

# --- Supervisor block (M15-M18) ---
# M15 unreadable name: a genuine ambiguity (Q-06). The oracle declines a binary
# truth (AMBIGUOUS) and the validator abstains to NEEDS_REVIEW (docs/08 section 8).
_M15 = Scenario(
    scenario_code="SC-015",
    target_rule="BR-EK1-015",
    origin_group_id="G015",
    variants=(
        # A blank supervisor name is a decided FAIL (counterfactual to the
        # ambiguity below, kept in the same group so both share one split).
        Variant(
            variant_id="G015-blank-name",
            kind=VariantKind.DEFECT,
            overrides={"supervisor_name": missing()},
            label_deltas={"BR-EK1-015": _FAIL},
        ),
        Variant(
            variant_id="G015-unreadable-name",
            kind=VariantKind.BOUNDARY,
            overrides={"supervisor_name": unreadable()},
            label_deltas={"BR-EK1-015": _AMBIGUOUS},
        ),
    ),
)
_M16 = _defect(
    "BR-EK1-016",
    "G016",
    "G016-blank-supervisor-title",
    {"supervisor_title": missing()},
    {"BR-EK1-016": _FAIL},
)
_M17 = _defect(
    "BR-EK1-017",
    "G017",
    "G017-invalid-supervisor-email",
    {"supervisor_email": present("gecersiz")},
    {"BR-EK1-017": _FAIL},
)
_M18 = _defect(
    "BR-EK1-018",
    "G018",
    "G018-invalid-supervisor-phone",
    {"supervisor_phone": present("gecersiz-tel")},
    {"BR-EK1-018": _FAIL},
)

# --- Timing / workday block (M21, M26) ---
# M21 approval after upload: isolated through the approval date (feeds only M21).
_M21 = _defect(
    "BR-EK1-021",
    "G021",
    "G021-approval-after-upload",
    {"approval_date": present("15.07.2026")},
    {"BR-EK1-021": _FAIL},
)
# M26 declared days not 20: isolated through declared_days (highest-priority FAIL).
_M26 = _defect(
    "BR-EK1-026",
    "G026",
    "G026-declared-not-20",
    {"declared_days": present("25")},
    {"BR-EK1-026": _FAIL},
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
