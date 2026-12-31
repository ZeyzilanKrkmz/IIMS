#!/usr/bin/env python3
"""Cross-platform quality gate runner for the IIMS project.

Why: the engineering standard (companion doc, section 11) requires a single
canonical local gate whose output honestly separates checks that actually ran
and passed, checks that failed, and checks that are not configured yet. This
runner never fakes a green result: every check reports its real subprocess exit
code, and components that do not exist yet are shown as NOT_CONFIGURED.

Usage:
    python scripts/gate.py --quick     # fast local checks
    python scripts/gate.py             # full gate (adds not-yet-configured parts)

Exit code is 0 only when no check is FAIL. NOT_CONFIGURED / NOT_RUN / SKIPPED
do not fail the gate but are always listed.
"""

from __future__ import annotations

import argparse
import importlib.util
import os
import subprocess
import sys
from dataclasses import dataclass
from enum import Enum
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
BACKEND_DIR = REPO_ROOT / "backend"
FRONTEND_DIR = REPO_ROOT / "frontend"
DEFAULT_TIMEOUT_SECONDS = 600


class Status(str, Enum):
    """Outcome of a single gate check."""

    PASS = "PASS"
    FAIL = "FAIL"
    NOT_RUN = "NOT_RUN"
    NOT_CONFIGURED = "NOT_CONFIGURED"
    SKIPPED = "SKIPPED"


@dataclass(frozen=True)
class CheckResult:
    """Result of one check: its name, status and a short human detail."""

    name: str
    status: Status
    detail: str


def _module_available(module: str) -> bool:
    """Return True when a Python module can be imported in this interpreter."""
    return importlib.util.find_spec(module) is not None


def _run(command: list[str], cwd: Path) -> tuple[int, str]:
    """Run a subprocess and return (exit_code, trimmed combined output).

    stderr is merged into stdout so failures are legible in the summary. A
    timeout or missing executable is turned into a non-zero code with a reason
    rather than an unhandled exception.
    """
    try:
        completed = subprocess.run(
            command,
            cwd=str(cwd),
            capture_output=True,
            text=True,
            timeout=DEFAULT_TIMEOUT_SECONDS,
            check=False,
        )
    except FileNotFoundError:
        return 127, f"executable not found: {command[0]}"
    except subprocess.TimeoutExpired:
        return 124, f"timed out after {DEFAULT_TIMEOUT_SECONDS}s"

    output = (completed.stdout or "") + (completed.stderr or "")
    return completed.returncode, output.strip()


def _tail(text: str, limit: int = 600) -> str:
    """Return the last ``limit`` characters of text for a compact detail line."""
    text = text.strip()
    if len(text) <= limit:
        return text
    return "..." + text[-limit:]


def check_backend_lint() -> CheckResult:
    """Lint the backend with ruff (pyflakes/pycodestyle/import order)."""
    name = "backend-lint (ruff)"
    if not BACKEND_DIR.exists():
        return CheckResult(name, Status.NOT_CONFIGURED, "backend/ does not exist")
    if not _module_available("ruff"):
        return CheckResult(name, Status.NOT_CONFIGURED, "ruff not installed")
    code, out = _run([sys.executable, "-m", "ruff", "check", "."], cwd=BACKEND_DIR)
    status = Status.PASS if code == 0 else Status.FAIL
    return CheckResult(name, status, _tail(out) or "no findings")


def check_backend_format() -> CheckResult:
    """Verify backend formatting with ruff format --check."""
    name = "backend-format (ruff)"
    if not BACKEND_DIR.exists():
        return CheckResult(name, Status.NOT_CONFIGURED, "backend/ does not exist")
    if not _module_available("ruff"):
        return CheckResult(name, Status.NOT_CONFIGURED, "ruff not installed")
    code, out = _run([sys.executable, "-m", "ruff", "format", "--check", "."], cwd=BACKEND_DIR)
    status = Status.PASS if code == 0 else Status.FAIL
    return CheckResult(name, status, _tail(out) or "formatted")


def check_backend_typecheck() -> CheckResult:
    """Static type-check the backend app package with mypy (strict)."""
    name = "backend-typecheck (mypy)"
    if not BACKEND_DIR.exists():
        return CheckResult(name, Status.NOT_CONFIGURED, "backend/ does not exist")
    if not _module_available("mypy"):
        return CheckResult(name, Status.NOT_CONFIGURED, "mypy not installed")
    code, out = _run([sys.executable, "-m", "mypy"], cwd=BACKEND_DIR)
    status = Status.PASS if code == 0 else Status.FAIL
    return CheckResult(name, status, _tail(out) or "no type errors")


def check_backend_tests() -> CheckResult:
    """Run backend unit/smoke tests with pytest."""
    name = "backend-tests (pytest)"
    if not BACKEND_DIR.exists():
        return CheckResult(name, Status.NOT_CONFIGURED, "backend/ does not exist")
    if not _module_available("pytest"):
        return CheckResult(name, Status.NOT_CONFIGURED, "pytest not installed")
    code, out = _run([sys.executable, "-m", "pytest", "-q"], cwd=BACKEND_DIR)
    # pytest exit code 5 means "no tests collected": a real gap, not a pass.
    if code == 0:
        status = Status.PASS
    elif code == 5:
        status = Status.NOT_CONFIGURED
    else:
        status = Status.FAIL
    return CheckResult(name, status, _tail(out) or "no output")


# High-signal markers; keep narrow to avoid false positives on synthetic data.
# Signatures are assembled from fragments so this scanner does not match its
# own source file when it scans the repository.
_PRIVATE_KEY_TAIL = "PRIVATE KEY" + "-----"
_SECRET_MARKERS = (
    "-----BEGIN RSA " + _PRIVATE_KEY_TAIL,
    "-----BEGIN OPENSSH " + _PRIVATE_KEY_TAIL,
    "-----BEGIN " + _PRIVATE_KEY_TAIL,
    "aws_secret_access" + "_key =",
)
_SCAN_SKIP_DIRS = {".git", ".worklogs", "node_modules", ".venv", "__pycache__", ".mypy_cache"}
_SCAN_SUFFIXES = {
    ".py", ".toml", ".md", ".txt", ".json", ".yml", ".yaml",
    ".ts", ".tsx", ".js", ".env", ".cfg", ".ini",
}


def check_secret_pii_inventory() -> CheckResult:
    """Repo hygiene: .gitignore protects sensitive paths and no secrets leak.

    Why: the standard requires that secrets, real .env files and private data
    never enter version control. This is a cheap tripwire, not a full scanner.
    """
    name = "secret/PII inventory"
    problems: list[str] = []

    gitignore = REPO_ROOT / ".gitignore"
    if not gitignore.exists():
        problems.append(".gitignore missing")
    else:
        ignore_text = gitignore.read_text(encoding="utf-8", errors="replace")
        for required in (".env", ".worklogs/", "private-data/"):
            if required not in ignore_text:
                problems.append(f".gitignore does not list {required}")

    real_env = REPO_ROOT / ".env"
    if real_env.exists():
        problems.append("real .env present at repo root (should be local-only)")

    for path in REPO_ROOT.rglob("*"):
        if not path.is_file():
            continue
        if any(part in _SCAN_SKIP_DIRS for part in path.relative_to(REPO_ROOT).parts):
            continue
        if path.suffix.lower() not in _SCAN_SUFFIXES:
            continue
        try:
            content = path.read_text(encoding="utf-8", errors="replace")
        except OSError as exc:  # pragma: no cover - defensive, surfaced as a problem
            problems.append(f"could not read {path.name}: {exc}")
            continue
        for marker in _SECRET_MARKERS:
            if marker in content:
                problems.append(f"possible secret in {path.relative_to(REPO_ROOT)}")
                break

    if problems:
        return CheckResult(name, Status.FAIL, "; ".join(problems))
    return CheckResult(name, Status.PASS, ".gitignore guards secrets; no markers found")


def _frontend_precondition(name: str) -> CheckResult | None:
    """Return a NOT_CONFIGURED result when the frontend cannot be checked here."""
    if not FRONTEND_DIR.exists():
        return CheckResult(name, Status.NOT_CONFIGURED, "frontend/ does not exist")
    if not (FRONTEND_DIR / "node_modules").exists():
        return CheckResult(
            name, Status.NOT_CONFIGURED, "node_modules missing; run `npm install` in frontend/"
        )
    return None


def _run_npm(name: str, args: list[str], ok_detail: str) -> CheckResult:
    """Run one npm script in frontend/ and map its real exit code to a status."""
    pre = _frontend_precondition(name)
    if pre is not None:
        return pre
    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    code, out = _run([npm, *args], cwd=FRONTEND_DIR)
    if code == 127:
        return CheckResult(name, Status.NOT_CONFIGURED, out)
    status = Status.PASS if code == 0 else Status.FAIL
    return CheckResult(name, status, _tail(out) if code != 0 else ok_detail)


def check_frontend_typecheck() -> CheckResult:
    """Static type-check the frontend with the TypeScript compiler."""
    return _run_npm("frontend-typecheck (tsc)", ["run", "lint"], "no type errors")


def check_frontend_tests() -> CheckResult:
    """Run frontend unit/component tests with vitest."""
    return _run_npm("frontend-tests (vitest)", ["test"], "all tests passed")


def check_frontend_build() -> CheckResult:
    """Verify the frontend production build actually succeeds."""
    return _run_npm("frontend-build (vite)", ["run", "build"], "build succeeded")


def check_frontend_e2e() -> CheckResult:
    """Run the Playwright end-to-end smoke (real backend + Vite via webServer).

    NOT_CONFIGURED (not FAIL) when Playwright or its browser is absent, so a fresh
    clone without `npx playwright install` is reported honestly instead of failing
    the gate. The Playwright config starts and tears down both servers itself.
    """
    name = "frontend-e2e (playwright)"
    pre = _frontend_precondition(name)
    if pre is not None:
        return pre
    if not (FRONTEND_DIR / "node_modules" / "@playwright" / "test").exists():
        return CheckResult(
            name,
            Status.NOT_CONFIGURED,
            "playwright not installed; run `npm install` then `npx playwright install chromium`",
        )
    npm = "npm.cmd" if sys.platform == "win32" else "npm"
    code, out = _run([npm, "run", "test:e2e"], cwd=FRONTEND_DIR)
    if code == 127:
        return CheckResult(name, Status.NOT_CONFIGURED, out)
    low = out.lower()
    if "executable doesn't exist" in low or "playwright install" in low:
        return CheckResult(
            name,
            Status.NOT_CONFIGURED,
            "playwright browser missing; run `npx playwright install chromium` in frontend/",
        )
    status = Status.PASS if code == 0 else Status.FAIL
    return CheckResult(name, status, _tail(out) if code != 0 else "e2e smoke passed")


def check_db_migrations() -> CheckResult:
    """Report migration and PostgreSQL-smoke status honestly.

    This check runs no database of its own. The Alembic migration round-trip is
    exercised offline by backend-tests on SQLite, and the opt-in PostgreSQL smoke
    (tests/integration/test_postgres_smoke.py) unskips and is run by backend-tests
    when IIMS_TEST_DATABASE_URL points at a throwaway PostgreSQL DSN. So this check
    only surfaces which of those is in effect; it never claims a run it did not do.
    """
    name = "db-migrations"
    versions = BACKEND_DIR / "alembic" / "versions"
    migration_files = sorted(versions.glob("[0-9]*.py")) if versions.is_dir() else []
    if not migration_files:
        return CheckResult(name, Status.NOT_CONFIGURED, "no alembic migrations found")
    count = len(migration_files)
    if os.getenv("IIMS_TEST_DATABASE_URL"):
        return CheckResult(
            name,
            Status.NOT_CONFIGURED,
            f"{count} alembic migration(s); PostgreSQL smoke ENABLED and run by "
            "backend-tests (IIMS_TEST_DATABASE_URL set)",
        )
    return CheckResult(
        name,
        Status.NOT_CONFIGURED,
        f"{count} alembic migration(s); round-trip covered offline by backend-tests "
        "(SQLite). Set IIMS_TEST_DATABASE_URL for the opt-in PostgreSQL smoke",
    )


def run_checks(quick: bool) -> list[CheckResult]:
    """Run the ordered set of checks for the selected mode."""
    results = [
        check_backend_lint(),
        check_backend_format(),
        check_backend_typecheck(),
        check_backend_tests(),
        check_secret_pii_inventory(),
    ]
    if not quick:
        results.append(check_frontend_typecheck())
        results.append(check_frontend_tests())
        results.append(check_frontend_build())
        results.append(check_frontend_e2e())
        results.append(check_db_migrations())
    return results


def print_summary(results: list[CheckResult], quick: bool) -> int:
    """Print a readable summary; return the process exit code (0 unless FAIL)."""
    mode = "quick" if quick else "full"
    print(f"IIMS quality gate ({mode} mode)")
    print("=" * 60)
    width = max(len(r.name) for r in results)
    for result in results:
        print(f"{result.name.ljust(width)}  {result.status.value:<16} {result.detail}")
    print("=" * 60)

    counts: dict[Status, int] = {}
    for result in results:
        counts[result.status] = counts.get(result.status, 0) + 1
    summary = ", ".join(f"{status.value}={counts[status]}" for status in Status if status in counts)
    print(f"Summary: {summary}")

    failed = counts.get(Status.FAIL, 0)
    if failed:
        print(f"GATE RESULT: FAIL ({failed} failing check(s))")
        return 1
    print("GATE RESULT: PASS (no failing checks; see NOT_CONFIGURED items above)")
    return 0


def main(argv: list[str] | None = None) -> int:
    """Entry point: parse arguments, run checks, print summary."""
    parser = argparse.ArgumentParser(description="IIMS cross-platform quality gate")
    parser.add_argument(
        "--quick",
        action="store_true",
        help="Run only the fast local checks (lint, format, typecheck, tests, hygiene).",
    )
    args = parser.parse_args(argv)
    results = run_checks(quick=args.quick)
    return print_summary(results, quick=args.quick)


if __name__ == "__main__":
    raise SystemExit(main())
