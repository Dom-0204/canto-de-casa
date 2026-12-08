"""Auth payload for the staff password login."""

from typing import Literal
from pydantic import BaseModel


class LoginRequest(BaseModel):
    password: str
    role: Literal["dono", "gerente", "funcionario"] | None = None
