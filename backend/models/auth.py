"""Auth payload for the admin password login."""

from pydantic import BaseModel


class LoginRequest(BaseModel):
    password: str
