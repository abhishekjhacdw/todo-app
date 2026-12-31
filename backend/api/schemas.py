"""Pydantic schemas for task API requests and responses."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class TaskRead(BaseModel):
    """Response body for a persisted task."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    is_done: bool
    created_at: datetime
    updated_at: datetime


class _RejectExtraFields(BaseModel):
    model_config = ConfigDict(extra="forbid")


class TaskCreate(_RejectExtraFields):
    """Request body for creating a task."""

    title: str = Field(min_length=1, max_length=255)

    @field_validator("title")
    @classmethod
    def title_must_not_be_blank(cls, value: str) -> str:
        """Reject empty titles after surrounding whitespace is removed."""
        normalized = value.strip()
        if not normalized:
            raise ValueError("Title must not be empty")
        return normalized


class TaskPatch(_RejectExtraFields):
    """Request body for updating task fields."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    is_done: bool | None = None

    @field_validator("title")
    @classmethod
    def optional_title_must_not_be_blank(cls, value: str | None) -> str | None:
        """Reject blank title changes while allowing omitted title."""
        if value is None:
            return None
        normalized = value.strip()
        if not normalized:
            raise ValueError("Title must not be empty")
        return normalized

    @model_validator(mode="after")
    def at_least_one_supported_field(self) -> TaskPatch:
        """Require PATCH bodies to include title or completion state."""
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title must not be null")
        if "is_done" in self.model_fields_set and self.is_done is None:
            raise ValueError("Completion state must not be null")
        values: dict[str, Any] = self.model_dump(exclude_unset=True)
        if "title" not in values and "is_done" not in values:
            raise ValueError("At least one supported field is required")
        return self
