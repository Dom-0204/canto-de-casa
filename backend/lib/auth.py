"""Staff sessions: role-specific passwords, JWTs in an httpOnly cookie, and RBAC dependencies."""

import os
from datetime import datetime, timedelta, timezone
from typing import Literal

import jwt
from fastapi import HTTPException, Request

COOKIE_NAME = "canto_admin"

StaffRole = Literal["dono", "gerente", "funcionario"]

ROLE_PERMISSIONS: dict[StaffRole, list[str]] = {
    "dono": ["dashboard", "cozinha", "pedidos", "cardapio", "loja", "clientes", "fiscal"],
    "gerente": ["cozinha", "pedidos", "cardapio", "loja", "clientes"],
    "funcionario": ["cozinha", "pedidos"],
}

ROLE_PASSWORD_ENV: dict[StaffRole, tuple[str, str]] = {
    "dono": ("ADMIN_PASSWORD", "cantodecasa123"),
    "gerente": ("MANAGER_PASSWORD", "gerente123"),
    "funcionario": ("STAFF_PASSWORD", "cozinha123"),
}


def role_password(role: StaffRole) -> str:
    env_name, default = ROLE_PASSWORD_ENV[role]
    return os.environ.get(env_name, default)


def admin_password() -> str:
    return role_password("dono")


def matching_roles(password: str) -> list[StaffRole]:
    return [role for role in ROLE_PASSWORD_ENV if password == role_password(role)]


def secret() -> str:
    return os.environ.get("ADMIN_SECRET", "canto-de-casa-dev-secret")


def create_token(role: StaffRole) -> str:
    payload = {
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
    }
    return jwt.encode(payload, secret(), algorithm="HS256")


def get_session_role(request: Request) -> StaffRole | None:
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        return None
    try:
        payload = jwt.decode(token, secret(), algorithms=["HS256"])
        role = payload.get("role")
        if role == "admin":
            return "dono"
        if isinstance(role, str) and role in ROLE_PERMISSIONS:
            return role
        return None
    except jwt.PyJWTError:
        return None


def is_admin(request: Request) -> bool:
    return get_session_role(request) is not None


def require_roles(*allowed_roles: StaffRole):
    async def dependency(request: Request) -> None:
        role = get_session_role(request)
        if role is None:
            raise HTTPException(status_code=401, detail="Faça login para acessar o painel")
        if role not in allowed_roles:
            raise HTTPException(status_code=403, detail="Seu perfil não tem acesso a este recurso")

    return dependency


require_admin = require_roles("dono", "gerente", "funcionario")
