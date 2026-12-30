"""Date-window variation tests (profiles.VALID_WINDOWS, window_for_group).

The load-bearing check is that every hand-verified window produces an all-PASS
baseline: a window with a wrong workday count or an out-of-range date would flip a
non-target rule and fail here, independently of the main oracle==validator test.
"""

from __future__ import annotations

import unittest

from app.modules.intelligence.rules.audit.pipeline import run_k_audit
from app.modules.intelligence.rules.contracts import Decision, Disposition
from research.generators.ek1_synth.builders import valid_baseline
from research.generators.ek1_synth.dataset import build_dataset
from research.generators.ek1_synth.oracle import K_CODES
from research.generators.ek1_synth.profiles import (
    VALID_WINDOWS,
    profile_for_group,
    window_for_group,
)

_SEED = 20261230


class DateWindowTest(unittest.TestCase):
    def test_every_window_yields_an_all_pass_baseline(self) -> None:
        profile = profile_for_group("G000-R0", _SEED)
        for window in VALID_WINDOWS:
            k_candidates = [
                c for c in run_k_audit(valid_baseline(profile, window)) if c.rule_code in K_CODES
            ]
            self.assertEqual(len(k_candidates), len(K_CODES))
            self.assertTrue(
                all(
                    c.disposition is Disposition.DECIDED and c.decision is Decision.PASS
                    for c in k_candidates
                ),
                f"window {window.start_text}-{window.end_text} is not all-PASS",
            )

    def test_window_for_group_is_deterministic(self) -> None:
        self.assertEqual(
            window_for_group("G005-R1", _SEED, pinned=False),
            window_for_group("G005-R1", _SEED, pinned=False),
        )

    def test_pinned_returns_the_canonical_window(self) -> None:
        self.assertEqual(window_for_group("G012-R0", _SEED, pinned=True), VALID_WINDOWS[0])

    def test_dataset_pins_the_date_family_but_varies_others(self) -> None:
        dataset = build_dataset(_SEED)
        # M12 (SC-012) and M21 (SC-021) override absolute dates, so their groups must
        # stay on the canonical window or an intended FAIL would flip.
        family_uploads = {
            item.document.context.uploaded_date
            for item in dataset
            if item.scenario_code in ("SC-012", "SC-021")
        }
        self.assertEqual(family_uploads, {VALID_WINDOWS[0].uploaded_date})
        # Across the whole dataset more than one window is actually exercised.
        self.assertGreater(len({item.document.context.uploaded_date for item in dataset}), 1)


if __name__ == "__main__":
    unittest.main()
