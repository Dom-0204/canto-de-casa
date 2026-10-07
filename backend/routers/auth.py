"""Admin auth: password login sets an httpOnly session cookie, logout clears it."""

from fastapi import APIRouter, HTTPException, Request, Response

from lib.auth import COOKIE_NAME, admin_password, create_token, is_admin
from models.auth import LoginRequest

router = APIRouter()


@router.post("/auth/login")
async def login(body: LoginRequest, response: Response):
    if body.password != admin_password():
        raise HTTPException(status_code=401, detail="Senha incorreta")
    response.set_cookie(
        key=COOKIE_NAME,
        value=create_token(),
        httponly=True,
        samesite="lax",
        max_age=7 * 24 * 3600,
        path="/",
    )
    return {"authenticated": True}


@router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie(COOKIE_NAME, path="/")
    return {"authenticated": False}


@router.get("/auth/me")
async def me(request: Request):
    return {"authenticated": is_admin(request)}
