from __future__ import annotations

import logging
from collections.abc import AsyncGenerator, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Annotated

import httpx
import jwt
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool

from .dev import CurrentUser, parse_dev_user
from .oidc import IdentityProviderUnavailable, TokenValidator
from .roles import APP_ROLES
from .settings import DevSettings, load_settings


logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class DevIdentity:
    default_user: CurrentUser


@asynccontextmanager
async def auth_lifespan(app: FastAPI) -> AsyncGenerator[None]:
    if not APP_ROLES:
        raise ValueError("The Auth Kit requires a rendered app role list")
    settings = load_settings(APP_ROLES)
    if isinstance(settings, DevSettings):
        app.state.auth = DevIdentity(parse_dev_user(settings.default_user, APP_ROLES))
        yield
    else:
        with httpx.Client(timeout=5.0) as client:
            app.state.auth = await run_in_threadpool(TokenValidator, settings, APP_ROLES, client)
            yield


def get_auth(request: Request) -> DevIdentity | TokenValidator:
    return request.app.state.auth


def current_user(request: Request, auth: Annotated[DevIdentity | TokenValidator, Depends(get_auth)]) -> CurrentUser:
    dev_user = request.headers.get("X-Dev-User")
    if isinstance(auth, DevIdentity):
        if dev_user is None:
            return auth.default_user
        try:
            return parse_dev_user(dev_user, APP_ROLES)
        except ValueError as exc:
            raise HTTPException(400, detail=str(exc)) from exc

    if dev_user is not None:
        logger.warning("Ignoring X-Dev-User in OIDC mode")
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() == "bearer" and token and not any(char.isspace() for char in token):
        try:
            return auth.validate(token)
        except jwt.InvalidTokenError as exc:
            raise HTTPException(401, detail="Invalid access token", headers={"WWW-Authenticate": "Bearer"}) from exc
        except IdentityProviderUnavailable as exc:
            logger.warning("Unable to refresh OIDC signing keys: %s", exc)
            raise HTTPException(503, detail="Identity provider unavailable") from exc
    raise HTTPException(401, detail="Bearer access token required", headers={"WWW-Authenticate": "Bearer"})


def require_user(user: Annotated[CurrentUser, Depends(current_user)]) -> CurrentUser:
    if not user.roles:
        raise HTTPException(403, detail="No app role assigned")
    return user


def require_role(*roles: str) -> Callable[..., CurrentUser]:
    if not roles or any(role not in APP_ROLES for role in roles):
        raise ValueError("require_role needs at least one declared app role")

    def guard(user: Annotated[CurrentUser, Depends(require_user)]) -> CurrentUser:
        if not any(role in user.roles for role in roles):
            raise HTTPException(403, detail="Required role not assigned")
        return user

    return guard
