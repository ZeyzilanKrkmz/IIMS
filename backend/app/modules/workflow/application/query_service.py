"""Workflow read side (CQRS): owner-scoped reads of an application aggregate.

Why separate from ``WorkflowCommandHandler``: the command handler is deliberately
command-only (every entry point mutates state through the reject-by-default
pipeline). Reads have a different shape - no idempotency, no version, no
compare-and-set - so keeping them here lets the command path stay honest to its
name while reads reuse the same D4 authorization (identity + permission + object
scope) and the same safe denial that never discloses existence or ownership.

This slice exposes owner reads (a student reading their own application) and
assigned reads (a coordinator or commission actor reading an application assigned to
them; Q-02 Option A, ADR-0006). Assignment is resolved from an ``AssignmentProvider``
port - a DEMO provider today - so the official assignment policy (still pending) can
replace the provider without changing this service. Both paths share one safe denial.
"""

from __future__ import annotations

from app.core.auth import Actor

from ..guards import check_read_access
from ..models import Application
from .ports import ApplicationRepository, AssignmentProvider


class ApplicationQueryService:
    """Authorized reads of workflow application aggregates."""

    def __init__(self, repository: ApplicationRepository, assignments: AssignmentProvider) -> None:
        self._repository = repository
        self._assignments = assignments

    def get_for_actor(self, actor: Actor, application_id: str) -> Application:
        """Return the application if ``actor`` is its owner or an assigned reader.

        Raises ``AuthorizationError`` when the actor lacks any read permission, or
        when the application is missing, owned by someone else, or not assigned to the
        actor - the same generic denial in every case, so a caller cannot probe which
        applications exist or who is assigned. Assignment is only consulted for a
        present application, so a missing one never triggers a provider lookup.
        """
        app = self._repository.get(application_id)
        assigned = app is not None and self._assignments.is_assigned(actor.actor_id, application_id)
        check_read_access(actor, app, assigned=assigned)
        assert app is not None  # check_read_access rejects None; narrows for typing.
        return app
