"""Reject-by-default workflow command handler (docs/04 section 8.1).

Order mirrors the specification: authorize (role/permission) first, then
idempotency, then load, object-scope, optimistic version, transition resolution,
per-transition guards, apply, compare-and-set persist, record idempotency. The
handler calls no AI tool and holds no long-running work. It is deterministic and
operates on immutable aggregates, returning a new version on every change.
"""

from __future__ import annotations

import dataclasses
import datetime
import hashlib
from collections.abc import Callable
from dataclasses import dataclass

from app.core.auth import AuthorizationError

from ..commands import (
    ApplyReviewDecision,
    Command,
    CreateApplication,
    SubmitApplication,
    TransitionCommand,
)
from ..errors import GuardBlockedError, IdempotencyConflictError
from ..guards import (
    check_object_scope,
    check_permission,
    check_submit_guard,
    check_version,
)
from ..models import Application, ApplicationStatus, CommissionReview
from ..transitions import resolve_transition
from .ports import ApplicationRepository, IdempotencyRecord, IdempotencyStore


@dataclass(frozen=True)
class CommandResult:
    """Outcome of handling a command: the resulting aggregate and replay flag."""

    application: Application
    replayed: bool


def _fingerprint(command: Command) -> str:
    """Stable payload fingerprint for idempotency (G-17).

    Includes the command kind, because ``asdict`` drops the ClassVar discriminator
    and two command types can otherwise share an identical field set.
    """
    payload = repr((command.KIND.value, dataclasses.asdict(command)))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


class WorkflowCommandHandler:
    """Applies workflow commands with authorization, idempotency and concurrency."""

    def __init__(
        self,
        repository: ApplicationRepository,
        idempotency: IdempotencyStore,
        clock: Callable[[], datetime.datetime],
    ) -> None:
        self._repo = repository
        self._idem = idempotency
        self._clock = clock

    def handle(self, command: Command) -> CommandResult:
        # G-01 part 1: role/permission, before any state is touched.
        check_permission(command.actor, command.KIND)

        fingerprint = _fingerprint(command)
        prior = self._idem.get(command.idempotency_key)
        if prior is not None:
            if prior.fingerprint != fingerprint:
                raise IdempotencyConflictError("idempotency key reused with new payload")
            stored = self._repo.get(prior.application_id)
            if stored is None:  # pragma: no cover - internal invariant
                raise RuntimeError("idempotent result references a missing application")
            return CommandResult(application=stored, replayed=True)

        if isinstance(command, CreateApplication):
            result = self._create(command)
        else:
            result = self._transition(command)

        self._idem.put(
            IdempotencyRecord(
                key=command.idempotency_key,
                fingerprint=fingerprint,
                application_id=result.application_id,
                version=result.version,
            )
        )
        return CommandResult(application=result, replayed=False)

    def _create(self, command: CreateApplication) -> Application:
        if self._repo.get(command.application_id) is not None:
            raise GuardBlockedError("ALREADY_EXISTS", "application id already exists")
        application = Application(
            application_id=command.application_id,
            owner_id=command.actor.actor_id,
            status=ApplicationStatus.DRAFT,
            version=1,
            created_at=self._clock(),
            internship_type=command.internship_type,
            organization_name=command.organization_name,
        )
        self._repo.add(application)
        return application

    def _transition(self, command: TransitionCommand) -> Application:
        app = self._repo.get(command.application_id)
        if app is None:
            # Safe denial: never reveal whether the resource exists or whose it is.
            raise AuthorizationError("not permitted for this resource")
        check_object_scope(command.actor, command, app)  # G-01 part 2
        check_version(app, command.expected_version)  # G-02
        target = resolve_transition(app.status, command)
        if isinstance(command, SubmitApplication):
            check_submit_guard(app)  # G-05 (DEMO)
        new_app = self._apply(app, command, target)
        self._repo.update(new_app, expected_version=app.version)  # compare-and-set
        return new_app

    def _apply(
        self, app: Application, command: TransitionCommand, target: ApplicationStatus
    ) -> Application:
        now = self._clock()
        next_version = app.version + 1
        if isinstance(command, SubmitApplication):
            return dataclasses.replace(app, status=target, version=next_version, submitted_at=now)
        if isinstance(command, ApplyReviewDecision):
            review = CommissionReview(
                review_id=command.review_id,
                application_id=app.application_id,
                application_version=app.version,
                decided_by=command.actor.actor_id,
                decision=command.decision,
                reason=command.reason,
                decided_at=now,
            )
            return dataclasses.replace(
                app, status=target, version=next_version, reviews=(*app.reviews, review)
            )
        return dataclasses.replace(app, status=target, version=next_version)
