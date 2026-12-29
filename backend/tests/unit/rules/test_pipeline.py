"""End-to-end K audit pipeline over a mock EK-1 document (docs/08 slice 3)."""

import dataclasses
import datetime
import unittest

from app.modules.intelligence.rules import reasons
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
from app.modules.intelligence.rules.manifest import ACTIVE_RULES, MODE_K


def _p(value: str) -> FieldObservation:
    return FieldObservation(field_key="x", state=ObservationState.PRESENT, normalized_value=value)


def _valid_document() -> Ek1Document:
    """A fully S1-compliant mock document; every K rule should PASS."""
    return Ek1Document(
        student_number=_p("202613709001"),
        student_name=_p("Ayşe Yılmaz"),
        identity_number=_p("10000000146"),  # synthetic, valid checksum, not 99-prefix
        student_email=_p("demo@example.test"),
        student_mobile=_p("5321234567"),
        org_name=_p("Test Teknoloji A.S."),
        org_field=_p("Yazilim"),
        org_email=_p("info@firma.test"),
        foreign_flag=_p("H"),
        start_date=_p("03.08.2026"),
        end_date=_p("28.08.2026"),
        saturday_flag=_p("H"),
        paid_flag=_p("E"),
        supervisor_name=_p("Doç. Dr. Hüseyin Güneş"),
        supervisor_title=_p("Daire Başkanı"),
        supervisor_email=_p("yetkili@firma.test"),
        supervisor_phone=_p("0266 123 45 67"),
        approval_date=_p("14.07.2026"),
        declared_days=_p("20"),
        context=PinnedContext(evaluation_year=2026, uploaded_date=datetime.date(2026, 7, 14)),
        calendar=S1_CALENDAR,
        org_phones=(_p("0266 123 45 67"),),
    )


class PipelineTest(unittest.TestCase):
    def test_ledger_has_25_rows_in_manifest_order(self):
        ledger = run_k_audit(_valid_document())
        self.assertEqual(len(ledger), 25)
        self.assertEqual(
            [c.rule_code for c in ledger],
            [spec.rule_code for spec in ACTIVE_RULES],
        )

    def test_valid_document_all_18_k_pass(self):
        ledger = run_k_audit(_valid_document())
        k_rows = [c for c in ledger if c.mode == MODE_K]
        self.assertEqual(len(k_rows), 18)
        self.assertTrue(all(c.decision is Decision.PASS for c in k_rows))

    def test_vh_rows_are_not_evaluated(self):
        ledger = run_k_audit(_valid_document())
        vh_rows = [c for c in ledger if c.mode != MODE_K]
        self.assertEqual(len(vh_rows), 7)
        self.assertTrue(all(c.disposition is Disposition.NOT_EVALUATED for c in vh_rows))
        self.assertTrue(all(c.decision is None for c in vh_rows))

    def test_single_defect_fails_only_its_row(self):
        document = dataclasses.replace(
            _valid_document(),
            student_number=FieldObservation(field_key="x", state=ObservationState.MISSING),
        )
        ledger = run_k_audit(document)
        by_code = {c.rule_code: c for c in ledger}
        self.assertEqual(by_code["BR-EK1-001"].decision, Decision.FAIL)
        self.assertEqual(by_code["BR-EK1-001"].reason_code, reasons.STUDENT_NO_MISSING)
        # Every other K row still passes.
        others = [c for c in ledger if c.mode == MODE_K and c.rule_code != "BR-EK1-001"]
        self.assertTrue(all(c.decision is Decision.PASS for c in others))

    def test_pipeline_is_deterministic(self):
        document = _valid_document()
        self.assertEqual(run_k_audit(document), run_k_audit(document))


if __name__ == "__main__":
    unittest.main()
