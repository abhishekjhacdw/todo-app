"""Repository operations for persisted shared tasks."""

from __future__ import annotations

from datetime import UTC, datetime
from typing import Literal

from sqlalchemy import Select, select
from sqlalchemy.orm import Session

from api.models import Task
from api.schemas import TaskCreate, TaskPatch

TaskStatusFilter = Literal["all", "open", "done"]


class TaskRepository:
    """Database access for shared tasks."""

    def __init__(self, session: Session) -> None:
        self._session = session

    def list(self, status: TaskStatusFilter) -> list[Task]:
        """Return tasks filtered by completion status."""
        statement: Select[tuple[Task]] = select(Task).order_by(Task.created_at.asc(), Task.id.asc())
        if status == "open":
            statement = statement.where(Task.is_done.is_(False))
        elif status == "done":
            statement = statement.where(Task.is_done.is_(True))
        return list(self._session.scalars(statement).all())

    def create(self, payload: TaskCreate) -> Task:
        """Create an open task."""
        now = datetime.now(UTC)
        task = Task(title=payload.title, is_done=False, created_at=now, updated_at=now)
        self._session.add(task)
        self._session.commit()
        self._session.refresh(task)
        return task

    def update(self, task_id: int, payload: TaskPatch) -> Task | None:
        """Update supported task fields and return the saved task."""
        task = self.get(task_id)
        if task is None:
            return None
        changes = payload.model_dump(exclude_unset=True)
        if "title" in changes:
            task.title = changes["title"]
        if "is_done" in changes:
            task.is_done = changes["is_done"]
        task.updated_at = datetime.now(UTC)
        self._session.commit()
        self._session.refresh(task)
        return task

    def delete(self, task_id: int) -> bool:
        """Delete a task by id."""
        task = self.get(task_id)
        if task is None:
            return False
        self._session.delete(task)
        self._session.commit()
        return True

    def get(self, task_id: int) -> Task | None:
        """Return a task by id when present."""
        return self._session.get(Task, task_id)
