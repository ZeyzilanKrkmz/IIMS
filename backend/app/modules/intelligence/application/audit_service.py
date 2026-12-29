"""Audit use case: evaluate a document and persist an immutable run.

The service is pure of framework detail. Time and identity are injected as
callables so a test pins them and the domain never reads the system clock
directly (docs/03 section 4). Idempotency is keyed on ``request_key``: replaying
the same request returns the existing run rather than creating a duplicate
(docs/03 section 6).
"""

from __future__ import annotations

import datetime
from collections.abc import Callable, Iterable

from ..rules.audit.document import Ek1Document
from ..rules.audit.pipeline import run_k_audit
from ..rules.contracts import Disposition, RuleCandidate
from ..rules.manifest import RULE_PACK_VERSION
from .models import AuditRun, AuditRunStatus
from .ports import AuditRepository


def _derive_status(ledger: Iterable[RuleCandidate]) -> AuditRunStatus:
    """Map a finished ledger to an honest run status.

    Any ERROR disposition fails the run. If every active rule was decided the run
    is SUCCEEDED; otherwise (for example V/H left NOT_EVALUATED) it is PARTIAL, so
    unevaluated rules are never dressed up as a complete pass.
    """
    has_unevaluated = False
    for candidate in ledger:
        if candidate.disposition is Disposition.ERROR:
            return AuditRunStatus.FAILED
        if candidate.disposition is Disposition.NOT_EVALUATED:
            has_unevaluated = True
    return AuditRunStatus.PARTIAL if has_unevaluated else AuditRunStatus.SUCCEEDED


class AuditService:
    """Create and read immutable audit runs over a repository port."""

    def __init__(
        self,
        repository: AuditRepository,
        clock: Callable[[], datetime.datetime],
        id_factory: Callable[[], str],
        rule_pack_version: str = RULE_PACK_VERSION,
    ) -> None:
        self._repository = repository
        self._clock = clock
        self._id_factory = id_factory
        self._rule_pack_version = rule_pack_version

    def request_audit(
        self,
        document: Ek1Document,
        request_key: str,
        source: str = "MOCK",
    ) -> AuditRun:
        """Evaluate ``document`` and persist the run, or return the existing one.

        Idempotent on ``request_key``: a replay returns the stored run unchanged,
        so a retried request never produces a second machine result.
        """
        existing = self._repository.find_by_request_key(request_key)
        if existing is not None:
            return existing

        ledger = run_k_audit(document)
        run = AuditRun(
            run_id=self._id_factory(),
            request_key=request_key,
            status=_derive_status(ledger),
            created_at=self._clock(),
            rule_pack_version=self._rule_pack_version,
            source=source,
            ledger=ledger,
        )
        self._repository.add(run)
        return run

    def get_run(self, run_id: str) -> AuditRun | None:
        return self._repository.get(run_id)

    def find_by_request_key(self, request_key: str) -> AuditRun | None:
        return self._repository.find_by_request_key(request_key)
