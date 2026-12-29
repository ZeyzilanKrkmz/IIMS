"""Active EK-1 rule manifest (docs/07 section 1 and 7; S1 pack S1-2026-10-17-v1).

The 25 active matters are 0-22, 25, 26: 18 K, 4 V (M0/M9/M10/M25) and 3 H
(M19/M20/M22). M23 is removed and M24 is merged into M0, so neither appears here
or in any label set (docs/07 section 7). This manifest is the single source for
the expected ledger shape (RE-X01) and does not itself evaluate anything.
"""

from __future__ import annotations

from dataclasses import dataclass

MODE_K: str = "K"
MODE_V: str = "V"
MODE_H: str = "H"

# Identity of the active S1 rule pack (docs/07 section 7). Pinned into every
# audit run snapshot so a historical result stays reproducible across pack bumps.
RULE_PACK_VERSION: str = "S1-2026-10-17-v1"


@dataclass(frozen=True)
class RuleSpec:
    """Static metadata for one active rule."""

    rule_code: str
    matter_no: int
    mode: str
    validator_key: str


def _code(matter_no: int) -> str:
    return f"BR-EK1-{matter_no:03d}"


def _spec(matter_no: int, mode: str, validator_key: str) -> RuleSpec:
    return RuleSpec(_code(matter_no), matter_no, mode, validator_key)


# Ordered by matter number; this order is the canonical ledger order.
ACTIVE_RULES: tuple[RuleSpec, ...] = (
    _spec(0, MODE_V, "ek1.route.v1"),
    _spec(1, MODE_K, "ek1.student_no.v1"),
    _spec(2, MODE_K, "ek1.student_name.v1"),
    _spec(3, MODE_K, "ek1.identity.v1"),
    _spec(4, MODE_K, "ek1.student_contact.v1"),
    _spec(5, MODE_K, "ek1.org_name.v1"),
    _spec(6, MODE_K, "ek1.org_field.v1"),
    _spec(7, MODE_K, "ek1.org_phone.v1"),
    _spec(8, MODE_K, "ek1.org_email.v1"),
    _spec(9, MODE_V, "ek1.worker_count.v1"),
    _spec(10, MODE_V, "ek1.engineer_count.v1"),
    _spec(11, MODE_K, "ek1.foreign.v1"),
    _spec(12, MODE_K, "ek1.date_order.v1"),
    _spec(13, MODE_K, "ek1.saturday.v1"),
    _spec(14, MODE_K, "ek1.paid.v1"),
    _spec(15, MODE_K, "ek1.supervisor_name.v1"),
    _spec(16, MODE_K, "ek1.supervisor_title.v1"),
    _spec(17, MODE_K, "ek1.supervisor_email.v1"),
    _spec(18, MODE_K, "ek1.supervisor_phone.v1"),
    _spec(19, MODE_H, "ek1.org_stamp.v1"),
    _spec(20, MODE_H, "ek1.supervisor_signature.v1"),
    _spec(21, MODE_K, "ek1.upload_deadline.v1"),
    _spec(22, MODE_H, "ek1.student_signature.v1"),
    _spec(25, MODE_V, "ek1.template_header.v1"),
    _spec(26, MODE_K, "ek1.workday_eligibility.v1"),
)

ACTIVE_RULE_CODES: frozenset[str] = frozenset(spec.rule_code for spec in ACTIVE_RULES)


def specs_for_mode(mode: str) -> tuple[RuleSpec, ...]:
    """Return the active rule specs for one evaluation mode."""
    return tuple(spec for spec in ACTIVE_RULES if spec.mode == mode)
