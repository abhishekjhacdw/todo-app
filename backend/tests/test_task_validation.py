"""Validation tests for shared task request boundaries."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.models import reset_database_bindings_for_tests

USER_HEADER = {"X-Dev-User": "office-user@example.test;user"}


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Generator[TestClient]:
    """Create an isolated app client backed by a temporary SQLite database."""
    monkeypatch.setenv("AUTH_MODE", "dev")
    monkeypatch.setenv("APP_ENV", "local")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'task-validation.sqlite3'}")
    reset_database_bindings_for_tests()
    app.dependency_overrides.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    reset_database_bindings_for_tests()


def _create_task(client: TestClient) -> dict[str, object]:
    response = client.post(
        "/api/tasks",
        headers=USER_HEADER,
        json={"title": "Check meeting room supplies"},
    )
    assert response.status_code == 201
    return response.json()


@pytest.mark.parametrize(
    "payload",
    [
        {"title": ""},
        {"title": "   "},
        {"title": None},
        {"title": "x" * 256},
        {"title": "Arrange badge pickup", "due_date": "2027-02-01"},
        {"title": "Arrange badge pickup", "reminder": "09:00"},
        {"title": "Arrange badge pickup", "staff_email": "person@example.test"},
        {"title": "Arrange badge pickup", "organization": "Operations"},
    ],
)
def test_ac_022_create_rejects_invalid_or_unsupported_fields(
    client: TestClient,
    payload: dict[str, object],
) -> None:
    """AC-022: create rejects invalid titles and unsupported fields."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies create request validation.
    response = client.post("/api/tasks", headers=USER_HEADER, json=payload)
    list_response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}
    assert list_response.json() == []


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"title": ""},
        {"title": "   "},
        {"title": None},
        {"is_done": None},
        {"is_done": "finished"},
        {"status": "Done"},
        {"tenant": "north-office"},
        {"title": "Review printer queue", "staff_name": "Office coordinator"},
    ],
)
def test_ac_022_patch_rejects_invalid_or_unsupported_fields(
    client: TestClient,
    payload: dict[str, object],
) -> None:
    """AC-022: patch rejects invalid values and unsupported fields."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies patch request validation.
    task = _create_task(client)

    response = client.patch(f"/api/tasks/{task['id']}", headers=USER_HEADER, json=payload)
    list_response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}
    assert list_response.json()[0]["title"] == "Check meeting room supplies"
    assert list_response.json()[0]["is_done"] is False


def test_ac_022_rejects_invalid_status_filter(client: TestClient) -> None:
    """AC-022: invalid filters return sanitized validation errors."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies status filter validation.
    response = client.get("/api/tasks?status=blocked", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}


def test_ac_022_rejects_invalid_task_id(client: TestClient) -> None:
    """AC-022: invalid ids return sanitized validation errors."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies path id validation.
    response = client.delete("/api/tasks/not-a-task-id", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}


def test_ac_022_missing_task_updates_and_deletes_return_not_found(
    client: TestClient,
) -> None:
    """AC-022: missing task edits and deletes return a stable not-found response."""
    # feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies missing task behavior.
    patch_response = client.patch(
        "/api/tasks/404",
        headers=USER_HEADER,
        json={"title": "Recheck mail room bins"},
    )
    delete_response = client.delete("/api/tasks/404", headers=USER_HEADER)

    assert patch_response.status_code == 404
    assert patch_response.json() == {"detail": "Task not found"}
    assert delete_response.status_code == 404
    assert delete_response.json() == {"detail": "Task not found"}
