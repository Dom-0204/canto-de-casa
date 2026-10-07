"""Menu catalog models: categories, products (with sizes), add-ons, and admin patches."""

from pydantic import BaseModel, Field


class Category(BaseModel):
    id: str
    name: str
    addon_price: float = 0.0
    sort_order: int = 0


class ProductSize(BaseModel):
    id: str
    name: str
    price: float


class Product(BaseModel):
    id: str
    category_id: str
    name: str
    description: str = ""
    image: str | None = None
    sizes: list[ProductSize] = Field(default_factory=list)
    available: bool = True
    sort_order: int = 0


class Addon(BaseModel):
    id: str
    category_id: str
    name: str
    available: bool = True


class MenuResponse(BaseModel):
    categories: list[Category]
    products: list[Product]
    addons: list[Addon]
    store_open: bool = True
    whatsapp: str = ""


# ---- Admin patches ----

class SizePatch(BaseModel):
    id: str
    name: str
    price: float = Field(ge=0)


class ProductPatch(BaseModel):
    available: bool | None = None
    sizes: list[SizePatch] | None = None


class AddonPatch(BaseModel):
    available: bool


class CategoryPatch(BaseModel):
    addon_price: float = Field(ge=0)
