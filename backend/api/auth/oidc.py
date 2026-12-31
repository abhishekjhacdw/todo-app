from __future__ import annotations

from threading import Lock
from time import monotonic
from typing import Any

import httpx
import jwt

from .dev import CurrentUser
from .settings import OIDCSettings, require_url


KEY_TTL_SECONDS = 300
# Bounds the requests that unauthenticated callers can cause by sending unknown key IDs.
REFRESH_INTERVAL_SECONDS = 5


class IdentityProviderUnavailable(RuntimeError):
    pass


class TokenValidator:
    def __init__(self, settings: OIDCSettings, app_roles: tuple[str, ...], client: httpx.Client) -> None:
        self.settings = settings
        self.app_roles = app_roles
        self.client = client
        self.lock = Lock()
        self.keys: dict[str, jwt.PyJWK] = {}
        self.expires_at = 0.0
        self.next_refresh = 0.0

        discovery = self._get_json(f"{settings.issuer.rstrip('/')}/.well-known/openid-configuration")
        if discovery.get("issuer") != settings.issuer:
            raise ValueError("OIDC discovery issuer does not match OIDC_ISSUER")
        for field in ("authorization_endpoint", "token_endpoint", "jwks_uri"):
            endpoint = discovery.get(field)
            if not isinstance(endpoint, str):
                raise ValueError(f"OIDC discovery is missing {field}")
            require_url(endpoint, field, app_env=settings.app_env)
        logout = discovery.get("end_session_endpoint")
        if logout is not None:
            if not isinstance(logout, str):
                raise ValueError("Invalid OIDC end_session_endpoint")
            require_url(logout, "end_session_endpoint", app_env=settings.app_env)
        self.metadata = {
            field: discovery[field]
            for field in ("issuer", "authorization_endpoint", "token_endpoint", "jwks_uri", "end_session_endpoint")
            if field in discovery
        }
        self.jwks_uri: str = discovery["jwks_uri"]
        self._refresh_keys()

    def _get_json(self, url: str) -> dict[str, Any]:
        try:
            response = self.client.get(url)
            response.raise_for_status()
            payload = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise IdentityProviderUnavailable("Unable to load OIDC provider metadata or signing keys") from exc
        if not isinstance(payload, dict):
            raise IdentityProviderUnavailable("Invalid OIDC provider response")
        return payload

    def _refresh_keys(self) -> None:
        keys = self._get_json(self.jwks_uri).get("keys")
        if not isinstance(keys, list):
            raise IdentityProviderUnavailable("Invalid OIDC signing key set")
        parsed: dict[str, jwt.PyJWK] = {}
        for key in keys:
            if (
                not isinstance(key, dict)
                or not isinstance(key.get("kid"), str)
                or key.get("kty") != "RSA"
                or key.get("use", "sig") != "sig"
                or key.get("alg", "RS256") != "RS256"
            ):
                continue
            try:
                parsed[key["kid"]] = jwt.PyJWK.from_dict(key, algorithm="RS256")
            except (jwt.PyJWTError, ValueError, TypeError) as exc:
                raise IdentityProviderUnavailable("Invalid OIDC RSA signing key") from exc
        if not parsed:
            raise IdentityProviderUnavailable("No OIDC RS256 signing keys are available")
        self.keys = parsed
        self.expires_at = monotonic() + KEY_TTL_SECONDS

    def _signing_key(self, kid: str) -> jwt.PyJWK:
        key = self.keys.get(kid)
        if key is not None and monotonic() < self.expires_at:
            return key
        with self.lock:
            now = monotonic()
            if (now >= self.expires_at or kid not in self.keys) and now >= self.next_refresh:
                self.next_refresh = now + REFRESH_INTERVAL_SECONDS
                self._refresh_keys()
            if monotonic() >= self.expires_at:
                raise IdentityProviderUnavailable("OIDC signing keys have expired")
            if kid not in self.keys:
                raise jwt.InvalidTokenError("Unknown signing key")
            return self.keys[kid]

    def validate(self, token: str) -> CurrentUser:
        header = jwt.get_unverified_header(token)
        kid = header.get("kid")
        if header.get("alg") != "RS256" or not isinstance(kid, str) or not kid:
            raise jwt.InvalidTokenError("Expected an RS256 token with a key ID")
        key = self._signing_key(kid)
        try:
            claims = jwt.decode(
                token, key=key, algorithms=["RS256"], issuer=self.settings.issuer,
                audience=self.settings.audience, leeway=60,
                options={"require": ["iss", "aud", "exp", "sub"], "strict_aud": True},
            )
        except (TypeError, OverflowError) as exc:
            raise jwt.InvalidTokenError("Malformed token claims") from exc
        if not claims["sub"]:
            raise jwt.InvalidTokenError("Empty subject")
        raw_roles = claims.get(self.settings.roles_claim, [])
        role_map = self.settings.role_map
        translated = (
            role if role_map is None else role_map.get(role)
            for role in (raw_roles if isinstance(raw_roles, list) else [])
            if isinstance(role, str)
        )
        roles = tuple(dict.fromkeys(role for role in translated if role is not None and role in self.app_roles))
        email, name = claims.get("email"), claims.get("name")
        return CurrentUser(claims["sub"], email if isinstance(email, str) else None,
                           name if isinstance(name, str) else None, roles)
