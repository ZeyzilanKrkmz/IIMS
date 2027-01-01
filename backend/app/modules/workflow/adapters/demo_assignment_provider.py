"""DEMO assignment provider (Q-02 Option A, ADR-0006). Development / test only.

An in-memory set of explicit ``(actor_id, application_id)`` assignments that
satisfies the ``AssignmentProvider`` port. There is NO official assignment policy
here (Q-02 pending): who may assign, by what unit and under what rule is a founder
decision. This adapter only demonstrates the authorization mechanism over synthetic
data and must not be applied to real identities. A policy-backed provider (its own
store, with an assignment workflow) will replace it behind the same ``is_assigned``
shape without changing the query service.

Mirrors ``DemoActorProvider``: a clearly-labelled dev stand-in, not production.
"""

from __future__ import annotations


class DemoAssignmentProvider:
    """Process-local explicit assignments. DEMO ONLY - synthetic data."""

    def __init__(self) -> None:
        self._pairs: set[tuple[str, str]] = set()

    def assign(self, actor_id: str, application_id: str) -> None:
        """Record a synthetic assignment (dev/test only; not an official action)."""
        self._pairs.add((actor_id, application_id))

    def is_assigned(self, actor_id: str, application_id: str) -> bool:
        """True when ``actor_id`` has a recorded assignment to ``application_id``."""
        return (actor_id, application_id) in self._pairs
