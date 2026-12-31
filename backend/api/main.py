"""Application entry point with BuildIQ Auth Kit wiring."""

from __future__ import annotations

import os
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .auth.deps import auth_lifespan
from .auth.routes import auth_mode
from .auth.routes import router as auth_router


class HealthResponse(BaseModel):
    """Public service health payload."""

    status: str
    auth_mode: str


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """Start the Auth Kit before any other application startup work."""
    async with auth_lifespan(app):
        yield


app = FastAPI(title="Todo App API", lifespan=lifespan)

app_base_url = os.environ.get("APP_BASE_URL")
if app_base_url:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[app_base_url.rstrip("/")],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

app.include_router(auth_router)


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    """Return public liveness information and the active auth mode."""
    return HealthResponse(status="ok", auth_mode=auth_mode(request))


@app.get("/api/ready", response_model=HealthResponse)
def ready(request: Request) -> HealthResponse:
    """Return public readiness information and the active auth mode."""
    return HealthResponse(status="ready", auth_mode=auth_mode(request))
