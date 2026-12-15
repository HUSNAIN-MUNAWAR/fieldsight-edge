from dataclasses import replace
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.database import SessionLocal
from app.main import app
import app.main as main_module
from app.models import TokenSession
from app.security import now, token_hash

client = TestClient(app)


def test_health_and_demo_login():
    assert client.get("/health").json()["status"] == "ok"
    response = client.post(
        "/api/auth/login", json={"email": "admin@fieldsight.demo", "password": "DemoPass123!"}
    )
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "Organization Admin"


def test_non_demo_context_requires_bearer_token(monkeypatch):
    monkeypatch.setattr(main_module, "SETTINGS", replace(main_module.SETTINGS, demo_mode=False))
    assert client.get("/api/v1/dashboard").status_code == 401


def test_refresh_tokens_expire_and_rotate():
    login = client.post(
        "/api/auth/login", json={"email": "admin@fieldsight.demo", "password": "DemoPass123!"}
    )
    refresh_token = login.json()["refresh_token"]

    rotated = client.post("/api/auth/refresh", headers={"X-Refresh-Token": refresh_token})
    assert rotated.status_code == 200
    next_refresh_token = rotated.json()["refresh_token"]
    assert next_refresh_token != refresh_token

    replay = client.post("/api/auth/refresh", headers={"X-Refresh-Token": refresh_token})
    assert replay.status_code == 401

    with SessionLocal() as db:
        session = db.scalar(
            select(TokenSession).where(TokenSession.refresh_hash == token_hash(next_refresh_token))
        )
        assert session is not None
        session.expires_at = now() - timedelta(minutes=1)
        db.commit()

    expired = client.post("/api/auth/refresh", headers={"X-Refresh-Token": next_refresh_token})
    assert expired.status_code == 401


def test_review_to_work_order_flow():
    finding = client.get("/api/defects", params={"review_state": "pending"}).json()[0]
    reviewed = client.post(
        f"/api/defects/{finding['id']}/review",
        json={"decision": "approve", "note": "Verified from synthetic evidence."},
    )
    assert reviewed.status_code == 200
    assert reviewed.json()["review_state"] == "verified"
    work = client.post(f"/api/defects/{finding['id']}/work-orders", json={"assignee": "Ayesha Malik"})
    assert work.status_code == 200
    assert work.json()["assignee"] == "Ayesha Malik"


def test_edge_sync_and_report_export():
    device = client.post("/api/devices/edge-03/sync")
    assert device.status_code == 200
    report = client.get("/api/reports/export.pdf")
    assert report.status_code == 200
    assert report.headers["content-type"].startswith("application/pdf")
