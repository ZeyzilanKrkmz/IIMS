"""Workflow read side (CQRS): owner-scoped reads of an application aggregate.

Why separate from ``WorkflowCommandHandler``: the command handler is deliberately
command-only (every entry point mutates state through the reject-by-default
pipeline). Reads have a different shape - no idempotency, no version, no
compare-and-set - so keeping them here lets the command path stay honest to its
name while reads reuse the same D4 authorization (identity + permission + object
scope) and the same safe denial that never discloses existence or ownership.

This slice exposes only the owner read (a student reading their own application);
reviewer/coordinator reads need an assignment-scope model that is not yet defined
(Q-02, docs/04) and are intentionally not invented here.
"""

from __future__ import annotations

from app.core.auth import Actor

from ..guards import check_read_access
from ..models import Application
from .ports import ApplicationRepository


class ApplicationQueryService:
    """Authorized reads of workflow application aggregates."""

    def __init__(self, repository: ApplicationRepository) -> None:
        self._repository = repository

    def get_for_actor(self, actor: Actor, application_id: str) -> Application:
        """Return the application if ``actor`` is its authorized owner.

        Raises ``AuthorizationError`` when the actor lacks the read permission, or
        when the application is missing or owned by someone else - the same generic
        denial in every case, so a caller cannot probe which applications exist.
        """
        app = self._repository.get(application_id)
        check_read_access(actor, app)
        assert app is not None  # check_read_access rejects None; narrows for typing.
        return app
