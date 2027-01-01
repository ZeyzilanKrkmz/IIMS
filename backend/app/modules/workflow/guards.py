"""Deterministic workflow guards (docs/04 section 4). No guard calls any AI tool.

G-01 is split in two: a role/permission check that needs no aggregate (run before
the aggregate is even loaded) and an object-scope check that needs the loaded
application (ownership). G-02 is the optimistic version check. A minimal DEMO G-05
checks that the submit snapshot's required fields are present.
"""

from __future__ import annotations

from app.core.auth import Actor, AuthorizationError, Permission

from .commands import Command, CommandKind
from .errors import GuardBlockedError, StaleVersionError
from .models import Application

# Which permission each command kind requires (docs/04 section 2, DEMO map).
REQUIRED_PERMISSION: dict[CommandKind, Permission] = {
    CommandKind.CREATE: Permission.APPLICATION_CREATE,
    CommandKind.SUBMIT: Permission.APPLICATION_SUBMIT_OWN,
    CommandKind.START_VALIDATION: Permission.VALIDATION_RUN,
    CommandKind.FINALIZE_VALIDATION: Permission.VALIDATION_RUN,
    CommandKind.APPLY_DECISION: Permission.REVIEW_DECIDE,
}

# Command kinds whose permission is "_own": the actor must own the resource. Other
# kinds are gated by permission alone this slice (assignment scope deferred, DEMO).
_OWNER_SCOPED: frozenset[CommandKind] = frozenset({CommandKind.SUBMIT})


def check_permission(actor: Actor, kind: CommandKind) -> None:
    """G-01 (part 1): the actor's role must grant the command's permission."""
    if not actor.has_permission(REQUIRED_PERMISSION[kind]):
        raise AuthorizationError(f"role {actor.role.value} lacks {kind.value}")


def check_object_scope(actor: Actor, command: Command, app: Application) -> None:
    """G-01 (part 2): owner-scoped commands require the actor to own the app.

    The error is generic so it never reveals the application exists or whose it is.
    """
    if command.KIND in _OWNER_SCOPED and app.owner_id != actor.actor_id:
        raise AuthorizationError("not permitted for this resource")


def check_read_access(actor: Actor, app: Application | None, *, assigned: bool = False) -> None:
    """Read access (D4): owner OR assigned, with one generic safe denial.

    The read is granted when either branch holds:

    - owner: the actor holds ``APPLICATION_READ_OWN`` and owns the application;
    - assigned: the actor holds ``APPLICATION_READ_ASSIGNED`` and a valid assignment
      links it to this application (``assigned``; Q-02 Option A, ADR-0006, DEMO).

    Every other case - missing (``None``), non-owned, unassigned, or lacking any read
    permission - raises the same generic denial, so a read never reveals whether an
    application exists, whose it is, or who is assigned (docs/04 section 10), exactly
    like the command-side safe denial. ``assigned`` is resolved by the caller from the
    assignment provider and defaults to False, so a caller that does not resolve it is
    denied by default (reject-by-default). A read is side-effect free, so the load
    happens before this check; an unauthorized role simply learns nothing.
    """
    if app is not None:
        owner_read = (
            actor.has_permission(Permission.APPLICATION_READ_OWN) and app.owner_id == actor.actor_id
        )
        assigned_read = actor.has_permission(Permission.APPLICATION_READ_ASSIGNED) and assigned
        if owner_read or assigned_read:
            return
    raise AuthorizationError("not permitted for this resource")


def check_version(app: Application, expected_version: int) -> None:
    """G-02: the caller's expected version must match the stored aggregate."""
    if app.version != expected_version:
        raise StaleVersionError(f"expected version {expected_version}, found {app.version}")


def check_submit_guard(app: Application) -> None:
    """G-05 (DEMO): required submit fields must be present.

    This is a placeholder for the real submission gate, which depends on an
    approved requirement plan (G-04/G-05, PENDING). It only checks that the DEMO
    required fields exist; it asserts no official submission policy.
    """
    missing = [
        name
        for name, value in (
            ("internship_type", app.internship_type),
            ("organization_name", app.organization_name),
        )
        if not value
    ]
    if missing:
        raise GuardBlockedError("MISSING_FIELDS", f"missing required fields: {missing}")
