"""Cupons de desconto: modelo + payloads de validação e admin."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

CouponType = Literal["percentual", "fixo"]


class Coupon(BaseModel):
    id: str
    code: str
    type: CouponType
    value: float
    min_order: float = 0.0
    description: str = ""
    active: bool = True
    created_at: datetime


class CouponCreate(BaseModel):
    code: str = Field(min_length=3, max_length=24)
    type: CouponType
    value: float = Field(ge=0)
    min_order: float = Field(default=0, ge=0)
    description: str = Field(default="", max_length=120)

    @model_validator(mode="after")
    def check_value(self):
        if self.type == "percentual" and not (0 < self.value <= 100):
            raise ValueError("Percentual deve estar entre 0 e 100")
        if self.type == "fixo" and self.value <= 0:
            raise ValueError("Valor do desconto deve ser maior que zero")
        return self


class CouponPatch(BaseModel):
    active: bool | None = None
    value: float | None = Field(default=None, ge=0)
    min_order: float | None = Field(default=None, ge=0)
    description: str | None = Field(default=None, max_length=120)


class CouponValidation(BaseModel):
    code: str = Field(min_length=3, max_length=24)
    subtotal: float = Field(ge=0)
