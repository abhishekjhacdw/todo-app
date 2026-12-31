"""Tests for TASK-AUTH-000 Auth Kit integration."""

from __future__ import annotations

from fastapi.testclient import TestClient

from api.auth.roles import APP_ROLES
from api.main import app


def test_ac_auth_001_health_returns_dev_auth_mode(monkeypatch) -> None:
    """Verify AC-AUTH-001 for TASK-AUTH-000."""
    # run f2c73246e6ad47a2a3a5e03b31c0f217:
    # health is public and reports dev mode.
    monkeypatch.setenv("AUTH_MODE", "dev")
    monkeypatch.setenv("APP_ENV", "local")
    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "auth_mode": "dev"}


def test_ac_auth_002_config_public_and_me_returns_dev_roles(monkeypatch) -> None:
    """Verify AC-AUTH-002 for TASK-AUTH-000."""
    # run f2c73246e6ad47a2a3a5e03b31c0f217:
    # config is public and /me exposes every dev role from roles.py.
    monkeypatch.setenv("AUTH_MODE", "dev")
    monkeypatch.setenv("APP_ENV", "local")
    with TestClient(app) as client:
        config_response = client.get("/api/auth/config")
        me_response = client.get("/api/auth/me")

    assert config_response.status_code == 200
    assert config_response.json() == {"auth_mode": "dev"}
    assert me_response.status_code == 200
    identity = me_response.json()
    assert identity["email"] == "dev@example.test"
    assert identity["roles"] == list(APP_ROLES)
