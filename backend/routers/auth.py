"""Admin auth: password login sets an httpOnly session cookie, logout clears it."""

from fastapi import APIRouter, HTTPException, Request, Response

from lib.auth import (
    COOKIE_NAME,
    ROLE_PERMISSIONS,
    StaffRole,
    create_token,
    get_session_role,
    matching_roles,
    role_password,
)
from models.auth import LoginRequest

router = APIRouter()


@router.post("/auth/login")
async def login(body: LoginRequest, response: Response):
    if body.role is not None:
        if body.password != role_password(body.role):
            raise HTTPException(status_code=401, detail="Senha incorreta")
        role: StaffRole = body.role
    else:
        matches = matching_roles(body.password)
        if len(matches) != 1:
            raise HTTPException(status_code=401, detail="Senha incorreta ou perfil necessário")
        role = matches[0]

    response.set_cookie(
        key=COOKIE_NAME,
        value=create_token(role),
        httponly=True,
        samesite="lax",
        max_age=7 * 24 * 3600,
        path="/",
    )
    return {"authenticated": True, "role": role, "permissions": ROLE_PERMISSIONS[role]}


@router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"authenticated": False}


@router.get("/auth/me")
async def me(request: Request):
    role = get_session_role(request)
    return {
        "authenticated": role is not None,
        "role": role,
        "permissions": ROLE_PERMISSIONS[role] if role is not None else [],
    }
