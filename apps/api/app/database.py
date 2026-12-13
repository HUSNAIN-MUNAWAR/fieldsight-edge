from __future__ import annotations

import os
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / ".data" / "fieldsight.db"
DEFAULT_DB_PATH.parent.mkdir(parents=True, exist_ok=True)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DEFAULT_DB_PATH}")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine_options = {"future": True, "pool_pre_ping": True, "connect_args": connect_args}
if not DATABASE_URL.startswith("sqlite"):
    engine_options.update(
        {
            "pool_size": int(os.getenv("DB_POOL_SIZE", "5")),
            "max_overflow": int(os.getenv("DB_MAX_OVERFLOW", "10")),
        }
    )
engine = create_engine(DATABASE_URL, **engine_options)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def database_status() -> dict[str, str]:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return {"status": "ok", "dialect": engine.url.get_backend_name()}
    except Exception as exc:  # pragma: no cover - defensive health boundary
        return {"status": "error", "dialect": engine.url.get_backend_name(), "detail": str(exc)[:180]}


def get_session() -> Iterator[Session]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def database_bootstrap_lock(bind: Engine, timeout_seconds: float = 60.0) -> Iterator[None]:
    """Serialize schema/bootstrap work across local workers and production replicas.

    Seed records are intentionally idempotent, but a read-before-insert sequence is
    not concurrency-safe by itself. SQLite gets an OS file lock beside its database;
    PostgreSQL uses a session-level advisory lock held for the whole bootstrap.
    """
    dialect = bind.dialect.name
    if dialect == "sqlite":
        database = bind.url.database
        if not database or database == ":memory:":
            yield
            return

        lock_path = Path(database).resolve().with_name(f".{Path(database).name}.bootstrap.lock")
        lock_path.parent.mkdir(parents=True, exist_ok=True)
        with lock_path.open("a+b") as lock_file:
            lock_file.seek(0, os.SEEK_END)
            if lock_file.tell() == 0:
                lock_file.write(b"\0")
                lock_file.flush()

            if os.name == "nt":
                import msvcrt

                deadline = time.monotonic() + timeout_seconds
                while True:
                    lock_file.seek(0)
                    try:
                        msvcrt.locking(lock_file.fileno(), msvcrt.LK_NBLCK, 1)
                        break
                    except OSError:
                        if time.monotonic() >= deadline:
                            raise TimeoutError(f"Timed out waiting for bootstrap lock: {lock_path}")
                        time.sleep(0.05)
                try:
                    yield
                finally:
                    lock_file.seek(0)
                    msvcrt.locking(lock_file.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl

                fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX)
                try:
                    yield
                finally:
                    fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)
        return

    if dialect == "postgresql":
        with bind.connect() as connection:
            connection.execute(text("SELECT pg_advisory_lock(hashtext('fieldsight-edge:bootstrap'))"))
            try:
                yield
            finally:
                connection.execute(text("SELECT pg_advisory_unlock(hashtext('fieldsight-edge:bootstrap'))"))
        return

    # Production configuration rejects unsupported databases; keep development
    # and test engines usable without inventing a lock primitive for them.
    yield
