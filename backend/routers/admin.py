"""Admin retaguarda: live order list, status transitions, store settings, menu editor."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from lib.auth import require_admin
from lib.db import db
from models.menu import AddonPatch, CategoryPatch, Product, ProductPatch
from models.orders import Order, StatusUpdate
from models.settings import SettingsUpdate, StoreSettings
from routers.menu import build_menu
from routers.orders import doc_to_order

router = APIRouter(dependencies=[Depends(require_admin)])


@router.get("/admin/orders", response_model=list[Order])
async def admin_orders():
    docs = await db.orders.find().sort("created_at", -1).to_list(200)
    return [doc_to_order(d) for d in docs]


@router.patch("/admin/orders/{order_id}/status", response_model=Order)
async def update_order_status(order_id: str, body: StatusUpdate):
    doc = await db.orders.find_one_and_update(
        {"id": order_id},
        {"$set": {"status": body.status, "updated_at": datetime.now(timezone.utc)}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return doc_to_order(doc)


@router.get("/admin/settings", response_model=StoreSettings)
async def get_settings():
    doc = await db.settings.find_one({"id": "store"})
    if not doc:
        return StoreSettings()
    return StoreSettings(**doc)


@router.put("/admin/settings", response_model=StoreSettings)
async def update_settings(body: SettingsUpdate):
    set_: dict = {"updated_at": datetime.now(timezone.utc)}
    if body.open is not None:
        set_["open"] = body.open
    if body.whatsapp is not None:
        set_["whatsapp"] = body.whatsapp.strip()
    doc = await db.settings.find_one_and_update(
        {"id": "store"}, {"$set": set_}, upsert=True, return_document=ReturnDocument.AFTER
    )
    return StoreSettings(**doc)


@router.get("/admin/menu")
async def admin_menu():
    return await build_menu()


@router.patch("/admin/products/{product_id}", response_model=Product)
async def patch_product(product_id: str, body: ProductPatch):
    set_: dict = {}
    if body.available is not None:
        set_["available"] = body.available
    if body.sizes is not None:
        set_["sizes"] = [s.model_dump() for s in body.sizes]
    if not set_:
        raise HTTPException(status_code=400, detail="Nada para atualizar")
    doc = await db.products.find_one_and_update(
        {"id": product_id}, {"$set": set_}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return Product(**doc)


@router.patch("/admin/addons/{addon_id}")
async def patch_addon(addon_id: str, body: AddonPatch):
    doc = await db.addons.find_one_and_update(
        {"id": addon_id}, {"$set": {"available": body.available}}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Adicional não encontrado")
    return {"id": doc["id"], "available": doc["available"]}


@router.patch("/admin/categories/{category_id}")
async def patch_category(category_id: str, body: CategoryPatch):
    doc = await db.categories.find_one_and_update(
        {"id": category_id}, {"$set": {"addon_price": body.addon_price}}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    return {"id": doc["id"], "addon_price": doc["addon_price"]}
