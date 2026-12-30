"""Evaluation reporting for the synthetic dataset (docs/08 sections 9, 12).

Joins the generator's reference labels with the K-audit predictions and produces
per-rule and micro (pooled) confusion/coverage metrics, plus an exclusion/unknown
reason-code breakdown. Pure computation here; CSV/JSON rendering lives in
``render`` and the CLI in ``build_report``.
"""
