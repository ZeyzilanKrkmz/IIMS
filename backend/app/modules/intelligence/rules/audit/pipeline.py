"""Run the deterministic K validators over a mock document into a rule ledger.

The ledger carries exactly one row per active rule (docs/07 section 5: 25
expected results, M0 included). The 18 K rules are evaluated; the 4 V and 3 H
rules are emitted as NOT_EVALUATED because their visual engine is not yet
available (and model selection is blocked on Q-05/Q-07). Nothing here invents a
V/H result, and the ledger is the machine result only, not a commission decision.
"""

from __future__ import annotations

from ..contracts import FieldObservation, ObservationState, RuleCandidate, k_not_evaluated
from ..manifest import ACTIVE_RULES, MODE_K, RuleSpec
from ..validators.ek1 import (
    date_order,
    email_contact,
    flags,
    identity,
    org_phone,
    presence,
    student_contact,
    student_name,
    student_no,
    supervisor_name,
    supervisor_phone,
    upload_deadline,
    workday_eligibility,
)
from .document import Ek1Document

_AMBIGUOUS = (ObservationState.UNREADABLE, ObservationState.CONFLICT)


def _org_phone_written_signal(document: Ek1Document) -> FieldObservation | None:
    """Collapse the company-phone array into M18's written-presence signal."""
    if any(obs.state is ObservationState.PRESENT for obs in document.org_phones):
        return FieldObservation(field_key="org.phone", state=ObservationState.PRESENT)
    if any(obs.state in _AMBIGUOUS for obs in document.org_phones):
        return FieldObservation(field_key="org.phone", state=ObservationState.UNREADABLE)
    return None


def _run_k_validators(document: Ek1Document) -> dict[str, RuleCandidate]:
    """Evaluate every K rule and key the candidate by its rule code."""
    results = (
        student_no.evaluate(document.student_number, document.context),
        student_name.evaluate(document.student_name),
        identity.evaluate(document.identity_number, document.nationality),
        student_contact.evaluate(document.student_email, document.student_mobile),
        presence.evaluate_org_name(document.org_name),
        presence.evaluate_org_field(document.org_field),
        org_phone.evaluate_org_phone(document.org_phones, document.org_phone_stamp),
        email_contact.evaluate_org_email(document.org_email, document.org_email_stamp),
        flags.evaluate_foreign(document.foreign_flag),
        date_order.evaluate(document.start_date, document.end_date),
        flags.evaluate_saturday(document.saturday_flag),
        flags.evaluate_paid(document.paid_flag),
        supervisor_name.evaluate(document.supervisor_name),
        presence.evaluate_supervisor_title(document.supervisor_title),
        email_contact.evaluate_supervisor_email(
            document.supervisor_email, document.supervisor_email_stamp
        ),
        supervisor_phone.evaluate_supervisor_phone(
            document.supervisor_phone,
            _org_phone_written_signal(document),
            document.supervisor_phone_stamp,
        ),
        upload_deadline.evaluate(document.approval_date, document.start_date, document.context),
        workday_eligibility.evaluate(
            document.declared_days,
            document.start_date,
            document.end_date,
            document.saturday_flag,
            document.calendar,
        ),
    )
    return {candidate.rule_code: candidate for candidate in results}


def _candidate_for(spec: RuleSpec, k_results: dict[str, RuleCandidate]) -> RuleCandidate:
    if spec.mode == MODE_K:
        return k_results[spec.rule_code]
    # V / H rules: visual engine not yet available -> explicit NOT_EVALUATED row.
    return k_not_evaluated(spec.rule_code, spec.validator_key, spec.mode)


def run_k_audit(document: Ek1Document) -> tuple[RuleCandidate, ...]:
    """Produce the 25-row machine ledger in canonical manifest order.

    K rules are decided; V/H rows are NOT_EVALUATED placeholders. The result is
    deterministic: the same document yields the same ledger.
    """
    k_results = _run_k_validators(document)
    return tuple(_candidate_for(spec, k_results) for spec in ACTIVE_RULES)
