"""Research tooling for the IIMS project (docs/08).

This package holds offline, synthetic-only research code: dataset generators,
evaluators and safe manifest/config helpers. It depends on the ``app`` backend
package but is never imported by production request paths. It lives under
``backend/`` so the single canonical quality gate (lint, strict type-check,
tests) covers it, matching the existing tree (docs/08 section 12: "actual repo
paths follow the existing tree").
"""
