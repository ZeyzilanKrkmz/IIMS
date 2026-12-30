"""Immutable audit-run snapshot (docs/03 section 6: audit request / finalization).

An ``AuditRun`` is the MACHINE result of evaluating one document revision against
a pinned rule pack. It deliberately carries NO human/commission decision field:
the commission review is a separate record in a separate bounded context
(ADR-012). Once created it is immutable; a re-audit produces a new run.
"""

from __future__ import annotations

import datetime
from dataclasses import dataclass
from enum import StrEnum

from ..rules.contracts import RuleCandidate


class AuditRunStatus(StrEnum):
    """Terminal status of an audit run (docs/03 sections 7 and 13).

    PARTIAL is the honest status for a MOCK K-only run: the K rules are fully
    evaluated but the V/H rules are NOT_EVALUATED because the visual engine is
    not yet available, so the run did not cover all active rules. No run is ever
    reported SUCCEEDED while active rules remain unevaluated.
    """

    SUCCEEDED = "SUCCEEDED"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


@dataclass(frozen=True)
class AuditRun:
    """One immutable machine-evaluation run over a document revision."""

    run_id: str
    request_key: str
    status: AuditRunStatus
    created_at: datetime.datetime
    rule_pack_version: str
    source: str  # e.g. "MOCK" - the extractor/profile that produced observations
    ledger: tuple[RuleCandidate, ...]
