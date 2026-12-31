"""Application entry point with BuildIQ Auth Kit wiring."""

from __future__ import annotations

import os
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from .auth.deps import auth_lifespan
from .auth.routes import auth_mode
from .auth.routes import router as auth_router
from .models import init_db
from .routes.tasks import router as tasks_router


class HealthResponse(BaseModel):
    """Public service health payload."""

    status: str
    auth_mode: str


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """Start the Auth Kit before any other application startup work."""
    async with auth_lifespan(app):
        init_db()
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
app.include_router(tasks_router)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    _request: Request,
    _exc: RequestValidationError,
) -> JSONResponse:
    """Return sanitized validation failures without echoing request bodies."""
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={"detail": "Invalid request"},
    )


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    """Return public liveness information and the active auth mode."""
    return HealthResponse(status="ok", auth_mode=auth_mode(request))


@app.get("/api/ready", response_model=HealthResponse)
def ready(request: Request) -> HealthResponse:
    """Return public readiness information and the active auth mode."""
    return HealthResponse(status="ready", auth_mode=auth_mode(request))
