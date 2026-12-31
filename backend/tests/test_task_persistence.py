"""Persistence and authorization tests for shared task behavior."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api.main import app
from api.models import reset_database_bindings_for_tests

RUN_ID = "f2c73246e6ad47a2a3a5e03b31c0f217"
USER_HEADER = {"X-Dev-User": "office-user@example.test;user"}
NO_ROLE_HEADER = {"X-Dev-User": "office-user@example.test;"}


@pytest.fixture
def database_url(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> str:
    """Configure a temporary SQLite database through the shared DB helper."""
    url = f"sqlite:///{tmp_path / 'task-persistence.sqlite3'}"
    monkeypatch.setenv("AUTH_MODE", "dev")
    monkeypatch.setenv("APP_ENV", "local")
    monkeypatch.setenv("DATABASE_URL", url)
    reset_database_bindings_for_tests()
    yield url
    reset_database_bindings_for_tests()


@pytest.fixture
def client(database_url: str) -> Generator[TestClient]:
    """Create an authenticated API client with a persisted test database."""
    del database_url
    app.dependency_overrides.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _create_task(client: TestClient, title: str) -> dict[str, object]:
    response = client.post("/api/tasks", headers=USER_HEADER, json={"title": title})
    assert response.status_code == 201
    return response.json()


def test_ac_022_user_role_crud_filters_and_database_refresh(
    database_url: str,
) -> None:
    """AC-022: user-role task CRUD, status filters, and DB refresh persistence pass."""
    # feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies CRUD, filters, and database persistence.
    del database_url
    with TestClient(app) as first_client:
        open_task = _create_task(first_client, "Prepare operations handoff")
        done_task = _create_task(first_client, "Refresh team calendar")

        patch_response = first_client.patch(
            f"/api/tasks/{done_task['id']}",
            headers=USER_HEADER,
            json={"title": "Publish team calendar", "is_done": True},
        )
        open_response = first_client.get("/api/tasks?status=open", headers=USER_HEADER)
        done_response = first_client.get("/api/tasks?status=done", headers=USER_HEADER)

        assert patch_response.status_code == 200
        assert patch_response.json()["is_done"] is True
        assert [task["id"] for task in open_response.json()] == [open_task["id"]]
        assert [task["id"] for task in done_response.json()] == [done_task["id"]]

    reset_database_bindings_for_tests()
    with TestClient(app) as refreshed_client:
        all_response = refreshed_client.get("/api/tasks?status=all", headers=USER_HEADER)
        saved_titles = [task["title"] for task in all_response.json()]

        delete_response = refreshed_client.delete(
            f"/api/tasks/{open_task['id']}",
            headers=USER_HEADER,
        )
        final_response = refreshed_client.get("/api/tasks?status=all", headers=USER_HEADER)

    assert all_response.status_code == 200
    assert saved_titles == ["Prepare operations handoff", "Publish team calendar"]
    assert delete_response.status_code == 204
    assert [task["id"] for task in final_response.json()] == [done_task["id"]]


def test_ac_022_requires_user_role_for_task_endpoints(client: TestClient) -> None:
    """AC-022: task endpoints enforce the Auth Kit user role."""
    # feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies role authorization.
    task = _create_task(client, "Confirm supply cabinet labels")

    responses = [
        client.get("/api/tasks", headers=NO_ROLE_HEADER),
        client.post("/api/tasks", headers=NO_ROLE_HEADER, json={"title": "Restock markers"}),
        client.patch(
            f"/api/tasks/{task['id']}",
            headers=NO_ROLE_HEADER,
            json={"is_done": True},
        ),
        client.delete(f"/api/tasks/{task['id']}", headers=NO_ROLE_HEADER),
    ]

    assert [response.status_code for response in responses] == [403, 403, 403, 403]


def test_ac_022_status_changes_keep_database_state(client: TestClient) -> None:
    """AC-022: done and not-done status changes persist in filtered lists."""
    # feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-005 ac_id=AC-022 verifies status update persistence.
    task = _create_task(client, "Update office seating chart")

    done_response = client.patch(
        f"/api/tasks/{task['id']}",
        headers=USER_HEADER,
        json={"is_done": True},
    )
    done_list = client.get("/api/tasks?status=done", headers=USER_HEADER)
    reopened_response = client.patch(
        f"/api/tasks/{task['id']}",
        headers=USER_HEADER,
        json={"is_done": False},
    )
    open_list = client.get("/api/tasks?status=open", headers=USER_HEADER)

    assert done_response.json()["is_done"] is True
    assert [item["id"] for item in done_list.json()] == [task["id"]]
    assert reopened_response.json()["is_done"] is False
    assert [item["id"] for item in open_list.json()] == [task["id"]]
