"""Cupons: validação pública (sacola/checkout) + CRUD no admin."""

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from lib.auth import require_roles
from lib.coupons import coupon_discount
from lib.db import db
from models.coupons import Coupon, CouponCreate, CouponPatch, CouponValidation
from routers.orders import _as_utc

public_router = APIRouter()
admin_router = APIRouter(dependencies=[Depends(require_roles("dono", "gerente"))])


def _norm(code: str) -> str:
    return code.strip().upper()


def _to_coupon(doc: dict) -> Coupon:
    doc = {**doc, "created_at": _as_utc(doc.get("created_at"))}
    return Coupon(**doc)


@public_router.post("/coupons/validate")
async def validate_coupon(body: CouponValidation):
    coupon = await db.coupons.find_one({"code": _norm(body.code)})
    if not coupon or not coupon.get("active", False):
        raise HTTPException(status_code=404, detail="Cupom não encontrado ou inativo")
    discount = coupon_discount(coupon, round(body.subtotal, 2))
    if discount is None:
        raise HTTPException(
            status_code=400,
            detail=f"Pedido mínimo de R$ {coupon.get('min_order', 0):.2f} para este cupom",
        )
    return {
        "code": coupon["code"],
        "type": coupon["type"],
        "value": coupon["value"],
        "min_order": coupon.get("min_order", 0),
        "discount": discount,
        "description": coupon.get("description", ""),
    }


@public_router.get("/coupons/active")
async def list_active_coupons():
    """Cupons ativos para o selo público na home (sem dados internos)."""
    docs = await db.coupons.find({"active": True}).sort("created_at", -1).to_list(20)
    return [
        {
            "code": d["code"],
            "type": d["type"],
            "value": d["value"],
            "min_order": d.get("min_order", 0),
            "description": d.get("description", ""),
        }
        for d in docs
    ]


@admin_router.get("/admin/coupons", response_model=list[Coupon])
async def list_coupons():
    docs = await db.coupons.find().sort("created_at", -1).to_list(100)
    return [_to_coupon(d) for d in docs]


@admin_router.post("/admin/coupons", response_model=Coupon, status_code=201)
async def create_coupon(body: CouponCreate):
    code = _norm(body.code)
    if await db.coupons.find_one({"code": code}, {"_id": 1}):
        raise HTTPException(status_code=409, detail="Já existe um cupom com esse código")
    coupon = Coupon(
        id=str(uuid.uuid4()),
        code=code,
        type=body.type,
        value=body.value,
        min_order=body.min_order,
        description=body.description.strip(),
        active=True,
        created_at=datetime.now(timezone.utc),
    )
    await db.coupons.insert_one(coupon.model_dump())
    return coupon


@admin_router.patch("/admin/coupons/{coupon_id}", response_model=Coupon)
async def patch_coupon(coupon_id: str, body: CouponPatch):
    set_: dict = {}
    if body.active is not None:
        set_["active"] = body.active
    if body.min_order is not None:
        set_["min_order"] = body.min_order
    if body.description is not None:
        set_["description"] = body.description.strip()
    if body.value is not None:
        current = await db.coupons.find_one({"id": coupon_id}, {"type": 1})
        if not current:
            raise HTTPException(status_code=404, detail="Cupom não encontrado")
        if current.get("type") == "percentual" and not (0 < body.value <= 100):
            raise HTTPException(status_code=400, detail="Percentual deve estar entre 0 e 100")
        if current.get("type") != "percentual" and body.value <= 0:
            raise HTTPException(status_code=400, detail="Valor do desconto deve ser maior que zero")
        set_["value"] = body.value
    if not set_:
        raise HTTPException(status_code=400, detail="Nada para atualizar")
    doc = await db.coupons.find_one_and_update(
        {"id": coupon_id}, {"$set": set_}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
    return _to_coupon(doc)


@admin_router.delete("/admin/coupons/{coupon_id}", status_code=204)
async def delete_coupon(coupon_id: str):
    result = await db.coupons.delete_one({"id": coupon_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Cupom não encontrado")
