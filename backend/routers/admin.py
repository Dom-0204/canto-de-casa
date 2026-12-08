"""Admin retaguarda: live orders, status, settings, menu CRUD, dashboard e clientes."""

import re
import unicodedata
import uuid
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException
from pymongo import ReturnDocument

from lib.auth import require_admin, require_roles
from lib.db import db
from models.menu import (
    Addon,
    AddonCreate,
    AddonPatch,
    Category,
    CategoryCreate,
    CategoryPatch,
    Product,
    ProductCreate,
    ProductPatch,
    ProductSize,
    SizePatch,
)
from models.orders import Order, StatusUpdate
from models.metrics import CustomerEntry, DashboardData, TopProduct
from models.settings import SettingsUpdate, StoreSettings
from routers.menu import build_menu
from routers.orders import doc_to_order

router = APIRouter(dependencies=[Depends(require_admin)])


def _slug(name: str, fallback: str) -> str:
    normalized = unicodedata.normalize("NFD", name)
    ascii_name = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name).strip("-")[:30] or fallback


def _gen_id(name: str, fallback: str) -> str:
    return f"{_slug(name, fallback)}-{uuid.uuid4().hex[:6]}"


async def _next_sort(collection: str, category_id: str | None = None) -> int:
    query = {"category_id": category_id} if category_id else {}
    doc = await db[collection].find_one(query, {"sort_order": 1}, sort=[("sort_order", -1)])
    return (doc["sort_order"] + 1) if doc else 1


# ---- Orders ----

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


# ---- Store settings ----

@router.get("/admin/settings", response_model=StoreSettings)
async def get_settings():
    doc = await db.settings.find_one({"id": "store"})
    if not doc:
        return StoreSettings()
    return StoreSettings(**doc)


@router.put(
    "/admin/settings",
    response_model=StoreSettings,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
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


# ---- Menu catalog (read + full CRUD) ----

@router.get(
    "/admin/menu",
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def admin_menu():
    return await build_menu()


@router.post(
    "/admin/products",
    response_model=Product,
    status_code=201,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def create_product(body: ProductCreate):
    category = await db.categories.find_one({"id": body.category_id})
    if not category:
        raise HTTPException(status_code=400, detail="Categoria inválida")
    pid = _gen_id(body.name, "produto")
    product = Product(
        id=pid,
        category_id=body.category_id,
        name=body.name.strip(),
        description=body.description.strip(),
        image=body.image,
        sizes=[
            ProductSize(id=f"{pid}-s{i + 1}", name=size.name.strip(), price=size.price)
            for i, size in enumerate(body.sizes)
        ],
        available=True,
        sort_order=await _next_sort("products", body.category_id),
    )
    await db.products.insert_one(product.model_dump())
    return product


@router.patch(
    "/admin/products/{product_id}",
    response_model=Product,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def patch_product(product_id: str, body: ProductPatch):
    set_: dict = {}
    if body.available is not None:
        set_["available"] = body.available
    if body.name is not None:
        set_["name"] = body.name.strip()
    if body.description is not None:
        set_["description"] = body.description.strip()
    if "image" in body.model_fields_set:
        set_["image"] = body.image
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


@router.delete(
    "/admin/products/{product_id}",
    status_code=204,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def delete_product(product_id: str):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Produto não encontrado")


@router.post(
    "/admin/categories",
    response_model=Category,
    status_code=201,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def create_category(body: CategoryCreate):
    category = Category(
        id=_gen_id(body.name, "categoria"),
        name=body.name.strip(),
        addon_price=body.addon_price,
        sort_order=await _next_sort("categories"),
    )
    await db.categories.insert_one(category.model_dump())
    return category


@router.patch(
    "/admin/categories/{category_id}",
    response_model=Category,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def patch_category(category_id: str, body: CategoryPatch):
    set_: dict = {}
    if body.name is not None:
        set_["name"] = body.name.strip()
    if body.addon_price is not None:
        set_["addon_price"] = body.addon_price
    if not set_:
        raise HTTPException(status_code=400, detail="Nada para atualizar")
    doc = await db.categories.find_one_and_update(
        {"id": category_id}, {"$set": set_}, return_document=ReturnDocument.AFTER
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    return Category(**doc)


@router.delete(
    "/admin/categories/{category_id}",
    status_code=204,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def delete_category(category_id: str):
    if await db.products.count_documents({"category_id": category_id}, limit=1) > 0:
        raise HTTPException(
            status_code=409, detail="Mova ou exclua os produtos desta categoria antes de removê-la"
        )
    await db.addons.delete_many({"category_id": category_id})
    result = await db.categories.delete_one({"id": category_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")


@router.post(
    "/admin/addons",
    response_model=Addon,
    status_code=201,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def create_addon(body: AddonCreate):
    category = await db.categories.find_one({"id": body.category_id})
    if not category:
        raise HTTPException(status_code=400, detail="Categoria inválida")
    addon = Addon(id=_gen_id(body.name, "adicional"), category_id=body.category_id, name=body.name.strip(), available=True)
    await db.addons.insert_one(addon.model_dump())
    return addon


@router.patch(
    "/admin/addons/{addon_id}",
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def patch_addon(addon_id: str, body: AddonPatch):
    doc = await db.addons.find_one_and_update(
        {"id": addon_id},
        {"$set": {"available": body.available}},
        return_document=ReturnDocument.AFTER,
    )
    if not doc:
        raise HTTPException(status_code=404, detail="Adicional não encontrado")
    return {"id": doc["id"], "available": doc["available"]}


@router.delete(
    "/admin/addons/{addon_id}",
    status_code=204,
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def delete_addon(addon_id: str):
    result = await db.addons.delete_one({"id": addon_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Adicional não encontrado")


# ---- Dashboard operacional + clientes (tudo derivado dos pedidos reais) ----

@router.get(
    "/admin/dashboard",
    response_model=DashboardData,
    dependencies=[Depends(require_roles("dono"))],
)
async def dashboard():
    tz = ZoneInfo("America/Sao_Paulo")
    start_today = datetime.now(tz).replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)

    today_docs = await db.orders.find({"created_at": {"$gte": start_today}}).to_list(500)
    today_valid = [o for o in today_docs if o.get("status") != "cancelado"]
    revenue = round(sum(o["total"] for o in today_valid), 2)
    count = len(today_valid)

    pending = await db.orders.count_documents({"status": "pendente"})
    preparing = await db.orders.count_documents({"status": "em_preparo"})
    ready = await db.orders.count_documents({"status": "saiu_para_entrega"})

    pipeline = [
        {"$match": {"created_at": {"$gte": week_ago}, "status": {"$ne": "cancelado"}}},
        {"$unwind": "$items"},
        {"$group": {
            "_id": "$items.product_name",
            "qty": {"$sum": "$items.quantity"},
            "revenue": {"$sum": {"$multiply": ["$items.unit_price", "$items.quantity"]}},
        }},
        {"$sort": {"qty": -1}},
        {"$limit": 5},
    ]
    top = [
        TopProduct(name=doc["_id"], qty=doc["qty"], revenue=round(doc["revenue"], 2))
        for doc in await db.orders.aggregate(pipeline).to_list(5)
    ]
    paused = [
        doc["name"]
        for doc in await db.products.find({"available": False}, {"name": 1, "_id": 0}).sort("name", 1).to_list(50)
    ]
    return DashboardData(
        today_revenue=revenue,
        today_orders=count,
        avg_ticket=round(revenue / count, 2) if count else 0.0,
        pending_count=pending,
        preparing_count=preparing,
        ready_count=ready,
        top_products=top,
        paused_products=paused,
    )


@router.get(
    "/admin/customers",
    response_model=list[CustomerEntry],
    dependencies=[Depends(require_roles("dono", "gerente"))],
)
async def customers():
    pipeline = [
        {"$sort": {"created_at": -1}},
        {"$group": {
            "_id": "$customer_phone",
            "name": {"$first": "$customer_name"},
            "orders_count": {"$sum": 1},
            "total_spent": {"$sum": "$total"},
            "last_order": {"$first": "$created_at"},
        }},
        {"$sort": {"last_order": -1}},
        {"$limit": 100},
    ]
    entries: list[CustomerEntry] = []
    for doc in await db.orders.aggregate(pipeline).to_list(100):
        last = doc["last_order"]
        if last and last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
        entries.append(
            CustomerEntry(
                phone=doc["_id"],
                name=doc["name"],
                orders_count=doc["orders_count"],
                total_spent=round(doc["total_spent"], 2),
                last_order=last or datetime.now(timezone.utc),
            )
        )
    return entries
