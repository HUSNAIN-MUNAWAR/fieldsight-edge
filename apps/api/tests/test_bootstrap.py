from __future__ import annotations

import multiprocessing
from pathlib import Path

from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.bootstrap import bootstrap_database
from app.models import Membership


def _bootstrap_worker(database_url: str) -> None:
    engine = create_engine(database_url, connect_args={"check_same_thread": False})
    bootstrap_database(engine)


def test_concurrent_bootstrap_is_idempotent(tmp_path: Path) -> None:
    database_url = f"sqlite:///{tmp_path / 'concurrent.db'}"
    context = multiprocessing.get_context("spawn")
    processes = [context.Process(target=_bootstrap_worker, args=(database_url,)) for _ in range(2)]

    for process in processes:
        process.start()
    for process in processes:
        process.join(90)

    assert [process.exitcode for process in processes] == [0, 0]
    engine = create_engine(database_url)
    with Session(engine) as db:
        assert db.scalar(select(func.count()).select_from(Membership)) == 7
        assert (
            db.scalar(
                select(func.count())
                .select_from(Membership)
                .where(
                    Membership.user_id == "usr-platform",
                    Membership.organization_id == "org-solarvista",
                )
            )
            == 1
        )
