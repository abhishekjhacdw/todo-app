from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Request

from .deps import DevIdentity, get_auth, require_user
from .dev import CurrentUser
from .oidc import TokenValidator


router = APIRouter(prefix="/api/auth", tags=["auth"])


def auth_mode(request: Request) -> str:
    return "dev" if isinstance(get_auth(request), DevIdentity) else "oidc"


@router.get("/config")
def auth_config(auth: Annotated[DevIdentity | TokenValidator, Depends(get_auth)]) -> dict[str, object]:
    if isinstance(auth, DevIdentity):
        return {"auth_mode": "dev"}
    return {
        "auth_mode": "oidc",
        "issuer": auth.settings.issuer,
        "client_id": auth.settings.client_id,
        "app_base_url": auth.settings.app_base_url,
        "scopes": auth.settings.scopes,
        "metadata": auth.metadata,
    }


@router.get("/me")
def me(user: Annotated[CurrentUser, Depends(require_user)]) -> CurrentUser:
    return user
