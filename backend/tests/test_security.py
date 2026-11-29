import os
from datetime import date, datetime, timezone
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND = Path(__file__).resolve().parents[1]
REPO = BACKEND.parent
AUTH = {"Authorization": "Bearer test-token-value"}


@pytest.fixture(scope="module")
def client():
    from database import SessionLocal
    from main import app
    from models import ConditionRecord, NikkeiRecord

    db = SessionLocal()
    if db.query(ConditionRecord).count() == 0:
        db.add(
            ConditionRecord(
                action="stay",
                score=50.0,
                reason=None,
                recorded_at=datetime.now(timezone.utc),
            )
        )
    if db.query(NikkeiRecord).count() == 0:
        db.add(
            NikkeiRecord(
                date=date(2020, 1, 2),
                close_price=100.0,
                fetched_at=datetime.now(timezone.utc),
            )
        )
    db.commit()
    db.close()

    with TestClient(app) as test_client:
        yield test_client


def test_health_and_reads_stay_open(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/api/chart/?period=week&offset=0").status_code == 200
    assert client.get("/api/chart/bad-days?period=week&offset=0").status_code == 200
    assert client.get("/api/nikkei/?period=month&offset=0").status_code == 200


def test_cors_allows_only_configured_origin(client):
    allowed = client.get("/api/health", headers={"Origin": "http://localhost:3000"})
    assert allowed.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert allowed.headers.get("access-control-allow-credentials") is None

    blocked = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert blocked.headers.get("access-control-allow-origin") is None

    preflight = client.options(
        "/api/records/",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "authorization,content-type",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers["access-control-allow-origin"] == "http://localhost:3000"
    assert "authorization" in preflight.headers["access-control-allow-headers"].lower()


def test_wildcard_origin_is_ignored(monkeypatch):
    monkeypatch.setenv("CORS_ORIGINS", " *, https://app.example ")
    from main import configured_cors_origins

    assert configured_cors_origins() == ["https://app.example"]


def test_default_origins_are_local(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    from main import configured_cors_origins

    origins = configured_cors_origins()
    assert "*" not in origins
    assert "http://localhost:3000" in origins
    assert "http://127.0.0.1:3000" in origins


def test_record_write_requires_token(client):
    assert client.post("/api/records/", json={"action": "up"}).status_code == 401
    wrong = client.post(
        "/api/records/",
        json={"action": "up"},
        headers={"Authorization": "Bearer wrong-token"},
    )
    assert wrong.status_code == 401

    saved = client.post(
        "/api/records/",
        json={"action": "down", "reason": "test reason"},
        headers=AUTH,
    )
    assert saved.status_code == 200
    body = saved.json()
    assert body["action"] == "down"
    assert body["reason"] == "test reason"
    assert 0 <= body["score"] <= 100


def test_invalid_action_is_rejected(client):
    res = client.post("/api/records/", json={"action": "nope"}, headers=AUTH)
    assert res.status_code == 400


def test_writes_fail_closed_when_token_missing(client, monkeypatch):
    monkeypatch.setenv("API_TOKEN", "  ")
    res = client.post("/api/records/", json={"action": "stay"}, headers=AUTH)
    assert res.status_code == 503
    assert "test-token-value" not in res.text


def test_seed_requires_token_and_can_roundtrip(client):
    assert client.post("/api/seed/").status_code == 401
    assert client.delete("/api/seed/").status_code == 401

    wiped = client.delete("/api/seed/", headers=AUTH)
    assert wiped.status_code == 200
    assert wiped.json()["status"] == "reset"

    created = client.post("/api/seed/", headers=AUTH)
    assert created.status_code == 200
    created_body = created.json()
    assert created_body["status"] == "ok"
    assert created_body["condition_records"] > 0

    again = client.post("/api/seed/", headers=AUTH)
    assert again.json()["status"] == "skipped"


def test_startup_can_call_seed_directly():
    from database import SessionLocal
    from models import ConditionRecord
    from routers.seed import insert_seed_data

    db = SessionLocal()
    try:
        db.query(ConditionRecord).delete()
        db.commit()
        result = insert_seed_data(db)
        assert result["status"] == "ok"
    finally:
        db.close()


def test_nikkei_fetch_requires_token(client, monkeypatch):
    assert client.post("/api/nikkei/fetch").status_code == 401

    monkeypatch.setattr("routers.nikkei.fetch_nikkei_today", lambda: 123.5)
    res = client.post("/api/nikkei/fetch", headers=AUTH)
    assert res.status_code == 200
    assert res.json()["price"] == 123.5


def test_dockerfiles_end_as_non_root():
    def last_user(path):
        users = []
        for line in path.read_text().splitlines():
            stripped = line.strip()
            if stripped.startswith("USER "):
                users.append(stripped.split()[1])
        assert users, path
        assert users[-1] not in {"root", "0"}
        return users[-1]

    assert last_user(BACKEND / "Dockerfile") == "app"
    assert last_user(REPO / "frontend" / "Dockerfile") == "nginx"


def test_source_does_not_allow_every_origin():
    text = (BACKEND / "main.py").read_text()
    assert 'allow_origins=["*"]' not in text
    assert "allow_origins=['*']" not in text
    assert "allow_credentials=True" not in text


def test_frontend_sends_bearer_and_example_has_no_secret():
    client_js = (REPO / "frontend" / "src" / "api" / "client.js").read_text()
    assert "Authorization" in client_js
    assert "Bearer" in client_js
    assert "test-token-value" not in client_js

    example = (REPO / ".env.example").read_text()
    assert "API_TOKEN=replace-with-a-long-random-token" in example
    assert "CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000" in example
    assert "*" not in example.split("CORS_ORIGINS=", 1)[1].splitlines()[0]

    placeholder = (REPO / "frontend" / "public" / "config.json").read_text()
    assert '"token": ""' in placeholder
    assert "config.json" in client_js

    assert ".env" in (REPO / ".gitignore").read_text()

    nginx = (REPO / "frontend" / "nginx.conf").read_text()
    assert "listen 8080;" in nginx
    assert "Authorization" in nginx
    compose = (REPO / "docker-compose.yml").read_text()
    assert "3000:8080" in compose
    assert "API_TOKEN=${API_TOKEN:-}" in compose


def test_requirements_are_pinned():
    lines = [
        line.strip()
        for line in (BACKEND / "requirements.txt").read_text().splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    pins = {}
    for line in lines:
        name, version = line.split("==")
        pins[name] = version
    assert pins["fastapi"] == "0.165.0"
    assert pins["starlette"] == "1.10.0"
    assert pins["python-multipart"] == "0.0.34"
    assert pins["pydantic"] == "2.14.4"
    assert all("==" in line for line in lines)
