from __future__ import annotations

import json
import os
from collections.abc import Mapping
from dataclasses import dataclass
from urllib.parse import urlsplit


DEV_ENVIRONMENTS = frozenset({"local", "test", "qa"})
LOOPBACK_HOSTS = frozenset({"localhost", "127.0.0.1", "::1"})


def require_url(value: str, name: str, *, app_env: str, origin: bool = False) -> str:
    parts = urlsplit(value)
    if (
        not parts.hostname
        or parts.username is not None
        or parts.password is not None
        or "?" in value
        or "#" in value
        or (origin and parts.path not in ("", "/"))
        or (
            parts.scheme != "https"
            and not (parts.scheme == "http" and app_env in DEV_ENVIRONMENTS and parts.hostname in LOOPBACK_HOSTS)
        )
    ):
        raise ValueError(f"{name} must be an HTTPS {'origin' if origin else 'URL'} (HTTP is allowed for local testing)")
    return value.rstrip("/") if origin else value


@dataclass(frozen=True)
class DevSettings:
    default_user: str


@dataclass(frozen=True)
class OIDCSettings:
    issuer: str
    client_id: str
    audience: str
    app_base_url: str
    scopes: str
    roles_claim: str
    role_map: Mapping[str, str] | None
    app_env: str


def load_settings(
    app_roles: tuple[str, ...], environ: Mapping[str, str] | None = None,
) -> DevSettings | OIDCSettings:
    env = os.environ if environ is None else environ
    mode = env.get("AUTH_MODE")
    app_env = env.get("APP_ENV", "")
    if mode == "dev":
        if app_env not in DEV_ENVIRONMENTS:
            raise ValueError("AUTH_MODE=dev is only allowed with APP_ENV=local, test or qa")
        return DevSettings(env.get("DEV_DEFAULT_USER", f"dev@example.test;{','.join(app_roles)}"))
    if mode != "oidc":
        raise ValueError("AUTH_MODE must be explicitly set to dev or oidc")

    def required(name: str) -> str:
        value = env.get(name, "").strip()
        if not value:
            raise ValueError(f"{name} is required with AUTH_MODE=oidc")
        return value

    issuer = require_url(required("OIDC_ISSUER"), "OIDC_ISSUER", app_env=app_env)
    client_id = required("OIDC_CLIENT_ID")
    audience = required("OIDC_AUDIENCE")
    base_url = require_url(required("APP_BASE_URL"), "APP_BASE_URL", app_env=app_env, origin=True)
    scopes = env.get("OIDC_SCOPES", f"openid profile email api://{client_id}/access_as_user").strip()
    if "openid" not in scopes.split():
        raise ValueError("OIDC_SCOPES must include openid")
    roles_claim = env.get("OIDC_ROLES_CLAIM", "roles").strip()
    if not roles_claim:
        raise ValueError("OIDC_ROLES_CLAIM must not be empty")

    role_map = None
    if "ROLE_MAP" in env:
        try:
            role_map = json.loads(env["ROLE_MAP"])
        except json.JSONDecodeError as exc:
            raise ValueError("ROLE_MAP must be a JSON object mapping IdP values to app roles") from exc
        if not isinstance(role_map, dict) or any(
            not source or not isinstance(target, str) or target not in app_roles
            for source, target in role_map.items()
        ):
            raise ValueError("ROLE_MAP must be a JSON object mapping IdP values to app roles")
    return OIDCSettings(issuer, client_id, audience, base_url, scopes, roles_claim, role_map, app_env)
