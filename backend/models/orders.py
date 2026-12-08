"""Order models: creation payload (client sends ids, server prices), response, status updates."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, model_validator

from models.fiscal import OrderFiscalSummary

OrderStatus = Literal["pendente", "em_preparo", "saiu_para_entrega", "entregue", "cancelado"]
PaymentMethod = Literal["pix", "dinheiro", "cartao_credito", "cartao_debito"]
Fulfillment = Literal["entrega", "retirada"]


class Address(BaseModel):
    street: str = Field(min_length=3, max_length=120)
    number: str = Field(min_length=1, max_length=10)
    district: str = Field(min_length=2, max_length=60)
    complement: str = Field(default="", max_length=80)
    reference: str = Field(default="", max_length=120)


class OrderAddon(BaseModel):
    id: str
    name: str
    price: float


class OrderItemIn(BaseModel):
    product_id: str
    size_id: str | None = None
    addon_ids: list[str] = Field(default_factory=list, max_length=10)
    quantity: int = Field(default=1, ge=1, le=50)
    notes: str = Field(default="", max_length=200)


class OrderCreate(BaseModel):
    customer_name: str = Field(min_length=2, max_length=80)
    customer_phone: str = Field(min_length=10, max_length=20)
    fulfillment: Fulfillment
    address: Address | None = None
    payment_method: PaymentMethod
    change_for: float | None = Field(default=None, ge=0)
    notes: str = Field(default="", max_length=300)
    coupon_code: str | None = Field(default=None, max_length=24)
    items: list[OrderItemIn] = Field(min_length=1, max_length=30)

    @model_validator(mode="after")
    def address_required_for_delivery(self):
        if self.fulfillment == "entrega" and self.address is None:
            raise ValueError("Endereço obrigatório para entrega")
        return self


class OrderItem(BaseModel):
    product_id: str
    product_name: str
    category_id: str = ""
    size_id: str | None = None
    size_name: str = ""
    addons: list[OrderAddon] = Field(default_factory=list)
    unit_price: float
    quantity: int
    notes: str = ""
    fiscal_type: Literal["producao_propria", "revenda_st"] = "producao_propria"
    cfop: str = "5101"
    ncm: str = "19059090"
    csosn: str = "102"


class Order(BaseModel):
    id: str
    code: str
    status: OrderStatus = "pendente"
    customer_name: str
    customer_phone: str
    fulfillment: Fulfillment
    address: Address | None = None
    payment_method: PaymentMethod
    change_for: float | None = None
    notes: str = ""
    items: list[OrderItem] = Field(default_factory=list)
    subtotal: float
    delivery_fee: float = 0.0
    discount: float = 0.0
    coupon_code: str | None = None
    total: float
    pix_payload: str | None = None
    fiscal_summary: OrderFiscalSummary | None = None
    created_at: datetime
    updated_at: datetime


class StatusUpdate(BaseModel):
    status: OrderStatus
