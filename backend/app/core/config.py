"""Central application configuration.

Why: the engineering standard (docs/03 section 4) forbids reading environment
variables directly inside feature modules. All configuration is read here so
defaults, validation and provenance stay in one place, and secrets never leak
into feature code. Settings are immutable and loaded once.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from functools import lru_cache


@dataclass(frozen=True)
class Settings:
    """Immutable application settings loaded once from the environment."""

    app_name: str
    environment: str
    api_v1_prefix: str
    # SQLAlchemy URL for the audit store; None keeps the app on the in-memory
    # adapter (dev default). The URL may hold a password, so it is read from the
    # environment only and never has a committed default.
    database_url: str | None
    # Local JSON corpus for the FAQ assistant (ADR-0007), produced by
    # ``python -m app.modules.assistant.corpus.build``. None means the assistant
    # endpoint answers 503 ``corpus_unavailable``. It points at git-ignored data.
    assistant_corpus_path: str | None

    @property
    def is_production(self) -> bool:
        """True when running against a production-like environment."""
        return self.environment.strip().lower() == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings.

    This is the only place the backend reads ``os.environ``. Defaults are safe,
    non-secret development values; real secrets are supplied via an ignored
    local ``.env`` or OS secret storage, never committed.
    """
    database_url = os.getenv("IIMS_DATABASE_URL")
    return Settings(
        app_name=os.getenv("IIMS_APP_NAME", "IIMS Backend"),
        environment=os.getenv("IIMS_ENV", "development"),
        api_v1_prefix=os.getenv("IIMS_API_V1_PREFIX", "/api/v1"),
        database_url=database_url or None,
        assistant_corpus_path=os.getenv("IIMS_ASSISTANT_CORPUS_PATH") or None,
    )
