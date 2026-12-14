"""Keep the deterministic API suite isolated from the developer demo database."""

from __future__ import annotations

import os
from pathlib import Path
from tempfile import gettempdir

import pytest

# This module is loaded before test modules import app.main.  The application
# otherwise defaults to the persistent .data/fieldsight.db used by the local
# demo, which makes a prior manual run mutate later test expectations.
configured_database_url = os.getenv("DATABASE_URL")
TEST_DATABASE = (
    None if configured_database_url else Path(gettempdir()) / f"fieldsight-pytest-{os.getpid()}.db"
)
if TEST_DATABASE is not None:
    os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DATABASE.as_posix()}"

from app import models  # noqa: E402,F401  (register all tables before reset)
from app.bootstrap import bootstrap_database  # noqa: E402
from app.database import Base, engine  # noqa: E402


@pytest.fixture(autouse=True)
def reset_demo_state():
    """Give each test a fresh seeded database without touching demo artifacts."""
    if TEST_DATABASE is not None:
        Base.metadata.drop_all(bind=engine)
        bootstrap_database(engine)
    yield


def pytest_sessionfinish(session, exitstatus):  # noqa: ARG001
    """Remove the per-process test database after all workers finish."""
    engine.dispose()
    if TEST_DATABASE is None:
        return
    for suffix in ("", "-shm", "-wal"):
        try:
            Path(f"{TEST_DATABASE}{suffix}").unlink()
        except (FileNotFoundError, PermissionError):
            pass
