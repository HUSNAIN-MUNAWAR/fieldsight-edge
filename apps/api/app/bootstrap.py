"""Concurrency-safe local schema and deterministic demo bootstrap."""

from __future__ import annotations

from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, database_bootstrap_lock, engine
from .seed import seed_demo_data
from .seed_phase3 import seed_phase3_data


def bootstrap_database(bind: Engine = engine) -> None:
    """Create the local schema and seed records exactly once at a time."""
    with database_bootstrap_lock(bind):
        Base.metadata.create_all(bind=bind)
        if bind is engine:
            session = SessionLocal()
        else:
            session = Session(bind=bind, autoflush=False, expire_on_commit=False)
        with session:
            seed_demo_data(session)
            seed_phase3_data(session)
