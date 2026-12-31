from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class CurrentUser:
    sub: str
    email: str | None
    name: str | None
    roles: tuple[str, ...]


def parse_dev_user(value: str, app_roles: tuple[str, ...]) -> CurrentUser:
    email, separator, raw_roles = value.partition(";")
    email = email.strip()
    if not separator or email.count("@") != 1 or not all(email.split("@")) or any(c.isspace() for c in email):
        raise ValueError("Dev identity must use <email>;<comma-separated roles>")
    roles = tuple(dict.fromkeys(role for raw in raw_roles.split(",") if (role := raw.strip()) in app_roles))
    return CurrentUser(sub=email, email=email, name=email, roles=roles)
