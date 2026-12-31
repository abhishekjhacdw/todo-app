"""Database configuration and ORM models for persisted tasks."""

from __future__ import annotations

import os
from collections.abc import Generator
from datetime import UTC, datetime
from functools import lru_cache
from pathlib import Path

from sqlalchemy import Boolean, DateTime, Integer, String, create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


class Base(DeclarativeBase):
    """Base class for application ORM models."""


class Task(Base):
    """Shared office task persisted by the API."""

    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    is_done: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(UTC),
    )


def _default_sqlite_url() -> str:
    backend_root = Path(__file__).resolve().parents[1]
    return f"sqlite:///{backend_root / 'todo_app.sqlite3'}"


def _database_url() -> str:
    raw_url = os.environ.get("DATABASE_URL", "").strip()
    if not raw_url:
        return _default_sqlite_url()
    if raw_url.startswith("postgres://"):
        return raw_url.replace("postgres://", "postgresql+psycopg://", 1)
    if raw_url.startswith("postgresql://"):
        return raw_url.replace("postgresql://", "postgresql+psycopg://", 1)
    return raw_url


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    """Return the configured database engine."""
    database_url = _database_url()
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    return create_engine(database_url, connect_args=connect_args, pool_pre_ping=True)


@lru_cache(maxsize=1)
def _session_factory() -> sessionmaker[Session]:
    return sessionmaker(
        bind=get_engine(),
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


def init_db() -> None:
    """Create application tables when they do not already exist."""
    Base.metadata.create_all(bind=get_engine())


def get_session() -> Generator[Session]:
    """Yield a database session for request handlers."""
    with _session_factory()() as session:
        yield session


def reset_database_bindings_for_tests() -> None:
    """Clear cached database bindings so tests can swap DATABASE_URL."""
    _session_factory.cache_clear()
    get_engine.cache_clear()
