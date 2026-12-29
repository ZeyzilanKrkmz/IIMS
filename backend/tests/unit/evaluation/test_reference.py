"""Reference-label CSV I/O and validation (docs/08 section 6.2)."""

import unittest

from app.modules.intelligence.evaluation.join import (
    ConsensusProvenance,
    Eligibility,
    ReferenceLabel,
)
from app.modules.intelligence.evaluation.reference import (
    REFERENCE_CSV_HEADER,
    read_reference_labels,
    write_reference_labels,
)
from app.modules.intelligence.rules.contracts import Decision


class ReferenceCsvTest(unittest.TestCase):
    def test_round_trip(self):
        labels = (
            ReferenceLabel(
                "SYN-001",
                "BR-EK1-001",
                "1",
                Eligibility.INCLUDED,
                Decision.PASS,
                consensus_provenance=ConsensusProvenance.SYNTHETIC_ORACLE,
            ),
            ReferenceLabel(
                "SYN-001",
                "BR-EK1-003",
                "1",
                Eligibility.EXCLUDED,
                None,
                exclusion_reason_code="CONSENSUS_DISAGREEMENT",
            ),
        )
        restored = read_reference_labels(write_reference_labels(labels))
        self.assertEqual(restored, labels)

    def test_parses_docs_example_row(self):
        text = "\n".join(
            (",".join(REFERENCE_CSV_HEADER), "SYN-001,BR-EK1-001,1,PASS,INCLUDED,SYNTHETIC_ORACLE,")
        )
        labels = read_reference_labels(text)
        self.assertEqual(len(labels), 1)
        self.assertEqual(labels[0].reference_decision, Decision.PASS)
        self.assertEqual(labels[0].consensus_provenance, ConsensusProvenance.SYNTHETIC_ORACLE)

    def test_included_without_decision_rejected(self):
        with self.assertRaises(ValueError):
            write_reference_labels((ReferenceLabel("S", "R", "1", Eligibility.INCLUDED, None),))

    def test_excluded_with_decision_rejected(self):
        with self.assertRaises(ValueError):
            write_reference_labels(
                (ReferenceLabel("S", "R", "1", Eligibility.EXCLUDED, Decision.PASS),)
            )

    def test_bad_header_rejected(self):
        with self.assertRaises(ValueError):
            read_reference_labels("a,b,c\n1,2,3\n")


if __name__ == "__main__":
    unittest.main()
