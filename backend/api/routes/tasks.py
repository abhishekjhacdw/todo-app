"""Authenticated task management API routes."""

from __future__ import annotations

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from api.auth.deps import require_role
from api.models import get_session
from api.repositories.tasks import TaskRepository
from api.schemas import TaskCreate, TaskPatch, TaskRead

router = APIRouter(
    prefix="/api/tasks",
    tags=["tasks"],
    dependencies=[Depends(require_role("user"))],
)

StatusQuery = Literal["all", "open", "done"]


def task_repository(session: Annotated[Session, Depends(get_session)]) -> TaskRepository:
    """Build the task repository for a request."""
    return TaskRepository(session)


@router.get("", response_model=list[TaskRead])
def list_tasks(
    repository: Annotated[TaskRepository, Depends(task_repository)],
    task_status: Annotated[StatusQuery, Query(alias="status")] = "all",
) -> list[TaskRead]:
    """Return tasks filtered by status."""
    return repository.list(task_status)


@router.post("", response_model=TaskRead, status_code=status.HTTP_201_CREATED)
def create_task(
    payload: TaskCreate,
    repository: Annotated[TaskRepository, Depends(task_repository)],
) -> TaskRead:
    """Create a new open task."""
    return repository.create(payload)


@router.patch("/{task_id}", response_model=TaskRead)
def patch_task(
    task_id: int,
    payload: TaskPatch,
    repository: Annotated[TaskRepository, Depends(task_repository)],
) -> TaskRead:
    """Update a task title or completion state."""
    task = repository.update(task_id, payload)
    if task is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(
    task_id: int,
    repository: Annotated[TaskRepository, Depends(task_repository)],
) -> Response:
    """Delete a task."""
    if not repository.delete(task_id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Task not found")
    return Response(status_code=status.HTTP_204_NO_CONTENT)
