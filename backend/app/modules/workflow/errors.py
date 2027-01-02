"""Typed workflow denials, each mapping to a stable error code (docs/04 section 10).

Messages are safe and localizable and never contain PII, raw documents or another
owner's data. ``AuthenticationError`` / ``AuthorizationError`` live in app.core.auth
and carry their own codes (AUTH_REQUIRED / FORBIDDEN).
"""

from __future__ import annotations


class WorkflowError(Exception):
    """Base for workflow command denials. Subclasses set ``code``."""

    code = "WORKFLOW_ERROR"


class InvalidTransitionError(WorkflowError):
    """The command is not a legal transition from the current status."""

    code = "INVALID_TRANSITION"


class StaleVersionError(WorkflowError):
    """The expected version does not match the stored aggregate (G-02)."""

    code = "STALE_VERSION"


class IdempotencyConflictError(WorkflowError):
    """The idempotency key was reused with a different payload (G-17)."""

    code = "IDEMPOTENCY_CONFLICT"


class GuardBlockedError(WorkflowError):
    """A transition guard blocked the command; ``code`` names the guard reason."""

    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
