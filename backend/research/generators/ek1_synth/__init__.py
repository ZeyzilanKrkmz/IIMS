"""EK-1 synthetic dataset generator (observation layer; docs/08 section 4).

Scope (TASK-005, observation-layer slice): this generator produces typed
``Ek1Document`` observation sets and an independent reference-label set for the
18 deterministic K rules. It does NOT render PDFs and does NOT produce V/H visual
fixtures: that work needs a VLM/render stack that is blocked on Q-05/Q-07 and is
deferred to a later slice (docs/08 section 14, slice 4).

Two invariants are load-bearing:

1. Oracle independence. Expected labels are authored by hand as literal data in
   ``scenarios`` and composed in ``oracle``; the label path NEVER calls a
   production validator (docs/08 section 4: the oracle must not call the
   validator). A test re-runs the real validators to confirm they AGREE with the
   oracle, which also catches an unintended second defect (docs/08 EV-T05).
2. Group integrity. Every variant of one base scenario shares an
   ``origin_group_id`` and therefore one split, so counterfactual pairs never
   leak across DEV/BENCHMARK/HOLDOUT (docs/08 section 5).
"""
