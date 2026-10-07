"""Public menu: one endpoint returns the whole catalog + store state for instant load."""

from fastapi import APIRouter

from lib.db import db
from models.menu import Addon, Category, MenuResponse, Product

router = APIRouter()


async def build_menu() -> MenuResponse:
    cats = await db.categories.find().sort("sort_order", 1).to_list(100)
    prods = await db.products.find().sort("sort_order", 1).to_list(500)
    addon_docs = await db.addons.find().sort("category_id", 1).to_list(500)
    settings = await db.settings.find_one({"id": "store"})
    store_open = bool(settings.get("open", True)) if settings else True
    whatsapp = settings.get("whatsapp", "") if settings else ""
    return MenuResponse(
        categories=[Category(**c) for c in cats],
        products=[Product(**p) for p in prods],
        addons=[Addon(**a) for a in addon_docs],
        store_open=store_open,
        whatsapp=whatsapp,
    )


@router.get("/menu", response_model=MenuResponse)
async def get_menu():
    return await build_menu()
