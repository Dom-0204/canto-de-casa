"""Admin session: password from env, JWT in an httpOnly cookie, FastAPI dependency."""

import os
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import HTTPException, Request

COOKIE_NAME = "canto_admin"


def admin_password() -> str:
    return os.environ.get("ADMIN_PASSWORD", "cantodecasa123")


def secret() -> str:
    return os.environ.get("ADMIN_SECRET", "canto-de-casa-dev-secret")


def create_token() -> str:
    payload = {
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, secret(), algorithm="HS256")


def is_admin(request: Request) -> bool:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return False
    try:
        jwt.decode(token, secret(), algorithms=["HS256"])
        return True
    except jwt.PyJWTError:
        return False


async def require_admin(request: Request) -> None:
    if not is_admin(request):
        raise HTTPException(status_code=401, detail="Faça login para acessar o painel")
