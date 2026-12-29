"""Join / pair-state accounting tests (docs/08 section 8; EV-T06/08/09)."""

import datetime
import unittest

from app.modules.intelligence.evaluation.join import (
    Eligibility,
    ExpectedTarget,
    PredictionRow,
    ReferenceLabel,
    join_and_tally,
    predictions_from_ledger,
)
from app.modules.intelligence.evaluation.metrics import BinaryMetrics
from app.modules.intelligence.rules.audit.document import Ek1Document
from app.modules.intelligence.rules.audit.pipeline import run_k_audit
from app.modules.intelligence.rules.calendars.snapshot import S1_CALENDAR
from app.modules.intelligence.rules.contracts import (
    Decision,
    Disposition,
    FieldObservation,
    ObservationState,
    PinnedContext,
)
from app.modules.intelligence.rules.manifest import MODE_K, specs_for_mode

_V = "1"


def _target(code: str) -> ExpectedTarget:
    return ExpectedTarget(sample_id="SYN-1", rule_code=code, rule_version=_V)


def _label(code: str, eligibility: Eligibility, decision: Decision | None) -> ReferenceLabel:
    return ReferenceLabel("SYN-1", code, _V, eligibility, decision)


def _pred(code: str, disposition: Disposition, decision: Decision | None, version: str = _V):
    return PredictionRow("SYN-1", code, version, disposition, decision)


class JoinAccountingTest(unittest.TestCase):
    def test_pair_states(self):
        targets = [_target(f"R{i}") for i in range(1, 10)]
        labels = {
            ("SYN-1", "R1"): _label("R1", Eligibility.INCLUDED, Decision.FAIL),
            ("SYN-1", "R2"): _label("R2", Eligibility.INCLUDED, Decision.FAIL),
            ("SYN-1", "R3"): _label("R3", Eligibility.INCLUDED, Decision.PASS),
            ("SYN-1", "R4"): _label("R4", Eligibility.INCLUDED, Decision.PASS),
            ("SYN-1", "R5"): _label("R5", Eligibility.INCLUDED, Decision.PASS),
            ("SYN-1", "R6"): _label("R6", Eligibility.EXCLUDED, None),
            ("SYN-1", "R7"): _label("R7", Eligibility.INCLUDED, Decision.FAIL),
            # R8 has no label -> unknown
            ("SYN-1", "R9"): _label("R9", Eligibility.INCLUDED, Decision.PASS),
        }
        predictions = {
            ("SYN-1", "R1"): _pred("R1", Disposition.DECIDED, Decision.FAIL),  # tp
            ("SYN-1", "R2"): _pred("R2", Disposition.DECIDED, Decision.PASS),  # fn
            ("SYN-1", "R3"): _pred("R3", Disposition.DECIDED, Decision.FAIL),  # fp
            ("SYN-1", "R4"): _pred("R4", Disposition.DECIDED, Decision.PASS),  # tn
            ("SYN-1", "R5"): _pred("R5", Disposition.NEEDS_REVIEW, None),  # review
            # R7 has no prediction -> missing (reference FAIL)
            # R9 prediction carries a mismatched rule_version.
            ("SYN-1", "R9"): _pred("R9", Disposition.DECIDED, Decision.PASS, version="2"),
        }
        tally = join_and_tally(targets, labels, predictions)

        self.assertEqual(tally.n_expected, 9)
        self.assertEqual(tally.n_eligible, 7)
        self.assertEqual((tally.confusion.tp, tally.confusion.fn), (1, 1))
        self.assertEqual((tally.confusion.fp, tally.confusion.tn), (1, 1))
        self.assertEqual(tally.review, 1)
        self.assertEqual(tally.missing, 1)
        self.assertEqual(tally.version_mismatch, 1)
        self.assertEqual(tally.excluded, 1)
        self.assertEqual(tally.unknown, 1)
        self.assertEqual(tally.eligible_fail_nondecided, 1)  # R7

    def test_excluded_only_affects_its_target(self):
        targets = [_target("R1"), _target("R2")]
        labels = {
            ("SYN-1", "R1"): _label("R1", Eligibility.EXCLUDED, None),
            ("SYN-1", "R2"): _label("R2", Eligibility.INCLUDED, Decision.PASS),
        }
        predictions = {("SYN-1", "R2"): _pred("R2", Disposition.DECIDED, Decision.PASS)}
        tally = join_and_tally(targets, labels, predictions)
        self.assertEqual(tally.excluded, 1)
        self.assertEqual(tally.n_eligible, 1)
        self.assertEqual(tally.confusion.tn, 1)


def _valid_document() -> Ek1Document:
    def p(value: str) -> FieldObservation:
        return FieldObservation(
            field_key="x", state=ObservationState.PRESENT, normalized_value=value
        )

    return Ek1Document(
        student_number=p("202613709001"),
        student_name=p("Ayşe Yılmaz"),
        identity_number=p("10000000146"),
        student_email=p("demo@example.test"),
        student_mobile=p("5321234567"),
        org_name=p("Test A.S."),
        org_field=p("Yazilim"),
        org_email=p("info@firma.test"),
        foreign_flag=p("H"),
        start_date=p("03.08.2026"),
        end_date=p("28.08.2026"),
        saturday_flag=p("H"),
        paid_flag=p("E"),
        supervisor_name=p("Doç. Dr. Hüseyin Güneş"),
        supervisor_title=p("Daire Başkanı"),
        supervisor_email=p("yetkili@firma.test"),
        supervisor_phone=p("0266 123 45 67"),
        approval_date=p("14.07.2026"),
        declared_days=p("20"),
        context=PinnedContext(evaluation_year=2026, uploaded_date=datetime.date(2026, 7, 14)),
        calendar=S1_CALENDAR,
        org_phones=(p("0266 123 45 67"),),
    )


class EndToEndLedgerScoringTest(unittest.TestCase):
    """Score a mock audit ledger against an all-PASS K reference: perfect TN."""

    def test_all_k_pass_scores_perfectly(self):
        ledger = run_k_audit(_valid_document())
        predictions = predictions_from_ledger("SYN-1", ledger)
        k_codes = [spec.rule_code for spec in specs_for_mode(MODE_K)]
        targets = [_target(code) for code in k_codes]
        labels = {
            ("SYN-1", code): _label(code, Eligibility.INCLUDED, Decision.PASS) for code in k_codes
        }
        tally = join_and_tally(targets, labels, predictions)
        metrics = BinaryMetrics.from_tally(tally)

        self.assertEqual(tally.n_eligible, 18)
        self.assertEqual(tally.confusion.tn, 18)
        self.assertEqual(metrics.accuracy, 1.0)
        self.assertEqual(metrics.decision_coverage, 1.0)


if __name__ == "__main__":
    unittest.main()
