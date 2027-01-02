"""Identity & access (BC-01): a DEMO authentication + permission layer.

Why: the engineering standard's D4 rule requires every access to verify identity
AND permission AND object scope, not role alone. Real login/SSO is out of scope
(Q-02 pending), so this is a dev-only DEMO provider over synthetic actors, clearly
not production authentication. Object-scope (ownership/assignment) is checked in
the workflow layer, because it needs the loaded aggregate; this module owns only
identity and the role -> permission catalogue.

The role -> permission map here is a PROPOSED DEMO model (docs/04 section 2); it is
not the official authority model and must not be applied outside synthetic data.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from enum import StrEnum


class Role(StrEnum):
    """Synthetic actor roles (docs/04 section 2). DEMO, not the official model."""

    STUDENT = "STUDENT"
    COORDINATOR = "COORDINATOR"
    COMMISSION_REVIEWER = "COMMISSION_REVIEWER"
    COMMISSION_DECISION_AUTHORITY = "COMMISSION_DECISION_AUTHORITY"
    SYSTEM_ADMIN = "SYSTEM_ADMIN"


class Permission(StrEnum):
    """Permission keys (docs/04 section 2, proposed technical names)."""

    APPLICATION_CREATE = "application.create"
    APPLICATION_SUBMIT_OWN = "application.submit_own"
    APPLICATION_READ_OWN = "application.read_own"
    # Read one application aggregate you are assigned to (Q-02 Option A, ADR-0006).
    # Distinct from REVIEW_READ_ASSIGNED (a reserved review-queue capability): this
    # gates the single owner-or-assigned GET, not a review listing. DEMO/proposed.
    APPLICATION_READ_ASSIGNED = "application.read_assigned"
    VALIDATION_RUN = "validation.run"
    REVIEW_READ_ASSIGNED = "review.read_assigned"
    REVIEW_DECIDE = "review.decide"


# DEMO role -> permission map. SYSTEM_ADMIN deliberately holds NO application or
# review permission: a broad technical role grants no ownership of student data
# and no decision authority (docs/04 section 2 footnote).
_ROLE_PERMISSIONS: Mapping[Role, frozenset[Permission]] = {
    Role.STUDENT: frozenset(
        {
            Permission.APPLICATION_CREATE,
            Permission.APPLICATION_SUBMIT_OWN,
            Permission.APPLICATION_READ_OWN,
        }
    ),
    # COORDINATOR runs validation, which needs to read the application it validates;
    # it may read an application ASSIGNED to it (Q-02 Option A), never by role alone.
    Role.COORDINATOR: frozenset({Permission.VALIDATION_RUN, Permission.APPLICATION_READ_ASSIGNED}),
    Role.COMMISSION_REVIEWER: frozenset(
        {Permission.REVIEW_READ_ASSIGNED, Permission.APPLICATION_READ_ASSIGNED}
    ),
    Role.COMMISSION_DECISION_AUTHORITY: frozenset(
        {
            Permission.REVIEW_READ_ASSIGNED,
            Permission.REVIEW_DECIDE,
            Permission.APPLICATION_READ_ASSIGNED,
        }
    ),
    Role.SYSTEM_ADMIN: frozenset(),
}


@dataclass(frozen=True)
class Actor:
    """An authenticated system actor (a user), distinct from the domain Student."""

    actor_id: str
    role: Role

    def has_permission(self, permission: Permission) -> bool:
        """True if this actor's role grants ``permission`` in the DEMO map."""
        return permission in _ROLE_PERMISSIONS.get(self.role, frozenset())


class AuthenticationError(Exception):
    """No valid actor could be resolved from the credentials (AUTH_REQUIRED)."""

    code = "AUTH_REQUIRED"


class AuthorizationError(Exception):
    """The actor is authenticated but not permitted for this action/resource.

    The message is intentionally generic so it never discloses whether a resource
    exists or whose it is (docs/04 section 10: no cross-owner information leak).
    """

    code = "FORBIDDEN"


class DemoActorProvider:
    """Resolve a synthetic Actor from a dev-only token ``"<actor_id>:<ROLE>"``.

    DEMO ONLY: there is no password, signature or session; the token is a plain
    dev header value. A real provider (SSO/session) will replace this behind the
    same ``authenticate`` shape without changing callers.
    """

    def authenticate(self, token: str | None) -> Actor:
        """Return the Actor named by ``token`` or raise ``AuthenticationError``."""
        if not token or ":" not in token:
            raise AuthenticationError("missing or malformed DEMO actor token")
        actor_id, _, role_name = token.partition(":")
        actor_id = actor_id.strip()
        role_name = role_name.strip()
        if not actor_id:
            raise AuthenticationError("empty actor id")
        try:
            role = Role(role_name)
        except ValueError as exc:
            raise AuthenticationError(f"unknown role: {role_name}") from exc
        return Actor(actor_id=actor_id, role=role)
