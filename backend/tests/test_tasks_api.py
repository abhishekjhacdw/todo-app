"""Tests for TASK-001 task API behavior."""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from api.auth.deps import get_auth
from api.main import app
from api.models import reset_database_bindings_for_tests

RUN_ID = "f2c73246e6ad47a2a3a5e03b31c0f217"
USER_HEADER = {"X-Dev-User": "worker@example.test;user"}


class _OidcAuthDouble:
    def validate(self, _token: str) -> None:
        raise AssertionError("validate should not run when a bearer token is missing")


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Generator[TestClient]:
    """Create an isolated app client backed by a temporary SQLite database."""
    monkeypatch.setenv("AUTH_MODE", "dev")
    monkeypatch.setenv("APP_ENV", "local")
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{tmp_path / 'tasks.sqlite3'}")
    reset_database_bindings_for_tests()
    app.dependency_overrides.clear()
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    reset_database_bindings_for_tests()


def _create_task(client: TestClient, title: str) -> dict[str, object]:
    response = client.post("/api/tasks", headers=USER_HEADER, json={"title": title})
    assert response.status_code == 201
    return response.json()


def _use_oidc_auth_double() -> None:
    app.dependency_overrides[get_auth] = _OidcAuthDouble


def test_ac_001_get_tasks_returns_only_public_task_fields(client: TestClient) -> None:
    """AC-001: user role can GET tasks with only task response fields."""
    # feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-001 verifies list response shape.
    _create_task(client, "Order break room supplies")

    response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 200
    tasks = response.json()
    assert len(tasks) == 1
    assert set(tasks[0]) == {"id", "title", "is_done", "created_at", "updated_at"}
    assert tasks[0]["title"] == "Order break room supplies"


def test_ac_002_post_creates_open_task(client: TestClient) -> None:
    """AC-002: user role can POST a non-empty title and receive an open task."""
    # feature_id=REQ-002 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-002 verifies create persistence defaults.
    response = client.post("/api/tasks", headers=USER_HEADER, json={"title": "Reset lobby display"})

    assert response.status_code == 201
    task = response.json()
    assert task["title"] == "Reset lobby display"
    assert task["is_done"] is False
    assert isinstance(task["id"], int)


def test_ac_003_patch_changes_title_and_done_state(client: TestClient) -> None:
    """AC-003: user role can PATCH title and completion state."""
    # feature_id=REQ-003 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-003 verifies saved update response.
    task = _create_task(client, "Draft weekly checklist")

    response = client.patch(
        f"/api/tasks/{task['id']}",
        headers=USER_HEADER,
        json={"title": "Publish weekly checklist", "is_done": True},
    )

    assert response.status_code == 200
    updated = response.json()
    assert updated["title"] == "Publish weekly checklist"
    assert updated["is_done"] is True


def test_ac_004_delete_removes_task_from_later_lists(client: TestClient) -> None:
    """AC-004: user role can DELETE a task and it no longer appears in GET."""
    # feature_id=REQ-004 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-004 verifies delete persistence.
    task = _create_task(client, "Archive signed visitor sheets")

    delete_response = client.delete(f"/api/tasks/{task['id']}", headers=USER_HEADER)
    list_response = client.get("/api/tasks", headers=USER_HEADER)

    assert delete_response.status_code == 204
    assert list_response.status_code == 200
    assert list_response.json() == []


def test_ac_005_forbids_missing_role_and_unauthenticated_requests(client: TestClient) -> None:
    """AC-005: missing user role gets 403 and unauthenticated requests get Auth Kit failure."""
    # feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-005 verifies authorization failure modes.
    forbidden = client.get("/api/tasks", headers={"X-Dev-User": "worker@example.test;"})

    app.dependency_overrides[get_auth] = lambda: _OidcAuthDouble()
    unauthorized = client.get("/api/tasks")

    assert forbidden.status_code == 403
    assert unauthorized.status_code == 401
    assert unauthorized.json() == {"detail": "Bearer access token required"}


@pytest.mark.parametrize(
    ("method", "path", "json_body"),
    [
        ("post", "/api/tasks", {"title": "Update shared whiteboard"}),
        ("patch", "/api/tasks/1", {"is_done": True}),
        ("delete", "/api/tasks/1", None),
    ],
)
def test_ac_005_forbids_mutating_endpoints_without_user_role(
    client: TestClient,
    method: str,
    path: str,
    json_body: dict[str, object] | None,
) -> None:
    """AC-005: POST, PATCH, and DELETE require the user role."""
    # feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-005 verifies mutating endpoint role checks.
    response = client.request(
        method,
        path,
        headers={"X-Dev-User": "worker@example.test;"},
        json=json_body,
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    ("method", "path", "json_body"),
    [
        ("post", "/api/tasks", {"title": "Update shared whiteboard"}),
        ("patch", "/api/tasks/1", {"is_done": True}),
        ("delete", "/api/tasks/1", None),
    ],
)
def test_ac_005_rejects_mutating_endpoints_without_authentication(
    client: TestClient,
    method: str,
    path: str,
    json_body: dict[str, object] | None,
) -> None:
    """AC-005: POST, PATCH, and DELETE reject unauthenticated requests."""
    # feature_id=REQ-005 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-005 verifies mutating endpoint auth checks.
    _use_oidc_auth_double()

    response = client.request(method, path, json=json_body)

    assert response.status_code == 401
    assert response.json() == {"detail": "Bearer access token required"}


@pytest.mark.parametrize(
    "json_body",
    [
        {"title": ""},
        {"title": "   "},
    ],
)
def test_ac_006_rejects_blank_create_titles(
    client: TestClient,
    json_body: dict[str, str],
) -> None:
    """AC-006: blank POST titles are rejected and not persisted."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-006 verifies create title validation.
    response = client.post("/api/tasks", headers=USER_HEADER, json=json_body)
    list_response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}
    assert list_response.json() == []


@pytest.mark.parametrize(
    "field_name",
    [
        "due_date",
        "reminder",
        "staff_name",
        "staff_email",
        "creator_identity",
        "updater_identity",
        "usage_tracking",
        "tenant",
        "organization",
    ],
)
def test_ac_006_unsupported_fields_are_rejected(
    client: TestClient,
    field_name: str,
) -> None:
    """AC-006: unsupported fields are rejected and not persisted."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-006 verifies extra field rejection.
    response = client.post(
        "/api/tasks",
        headers=USER_HEADER,
        json={"title": "Check mail room labels", field_name: "not allowed"},
    )
    list_response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}
    assert list_response.json() == []


@pytest.mark.parametrize(
    "json_body",
    [
        {"title": ""},
        {"title": "   "},
        {"due_date": "2027-01-02"},
    ],
)
def test_ac_006_rejects_invalid_patch_payloads(
    client: TestClient,
    json_body: dict[str, str],
) -> None:
    """AC-006: invalid PATCH bodies are rejected and not persisted."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-006 verifies patch payload validation.
    task = _create_task(client, "Review reception checklist")

    response = client.patch(f"/api/tasks/{task['id']}", headers=USER_HEADER, json=json_body)
    get_response = client.get("/api/tasks", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}
    assert get_response.json()[0]["title"] == "Review reception checklist"


def test_ac_006_rejects_invalid_delete_task_id(client: TestClient) -> None:
    """AC-006: invalid DELETE task ids are rejected."""
    # feature_id=REQ-006 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-006 verifies delete path validation.
    response = client.delete("/api/tasks/not-a-task-id", headers=USER_HEADER)

    assert response.status_code == 400
    assert response.json() == {"detail": "Invalid request"}


def test_ac_007_status_filter_returns_matching_tasks(client: TestClient) -> None:
    """AC-007: status filter returns open, done, all, and rejects invalid status."""
    # feature_id=REQ-001 run_id=f2c73246e6ad47a2a3a5e03b31c0f217
    # task_id=TASK-001 ac_id=AC-007 verifies status filtering.
    open_task = _create_task(client, "Update office supply list")
    done_task = _create_task(client, "Close payroll cabinet")
    patch_response = client.patch(
        f"/api/tasks/{done_task['id']}",
        headers=USER_HEADER,
        json={"is_done": True},
    )

    open_response = client.get("/api/tasks?status=open", headers=USER_HEADER)
    done_response = client.get("/api/tasks?status=done", headers=USER_HEADER)
    all_response = client.get("/api/tasks?status=all", headers=USER_HEADER)
    invalid_response = client.get("/api/tasks?status=paused", headers=USER_HEADER)

    assert patch_response.status_code == 200
    assert [task["id"] for task in open_response.json()] == [open_task["id"]]
    assert [task["id"] for task in done_response.json()] == [done_task["id"]]
    assert {task["id"] for task in all_response.json()} == {open_task["id"], done_task["id"]}
    assert invalid_response.status_code == 400
