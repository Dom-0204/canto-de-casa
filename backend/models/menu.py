"""Menu catalog models: categories, products (with sizes), add-ons, and admin payloads."""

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


# ---- Admin payloads ----

class SizeIn(BaseModel):
    """Size without id — used on create (the server assigns ids)."""
    name: str = Field(min_length=1, max_length=40)
    price: float = Field(ge=0)


class SizePatch(BaseModel):
    id: str
    name: str
    price: float = Field(ge=0)


class ProductCreate(BaseModel):
    category_id: str
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=300)
    image: str | None = None
    sizes: list[SizeIn] = Field(min_length=1, max_length=6)


class ProductPatch(BaseModel):
    available: bool | None = None
    name: str | None = Field(default=None, min_length=2, max_length=80)
    description: str | None = Field(default=None, max_length=300)
    image: str | None = None  # explicit null clears the photo (checked via model_fields_set)
    sizes: list[SizePatch] | None = None


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    addon_price: float = Field(default=0, ge=0)


class CategoryPatch(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=60)
    addon_price: float | None = Field(default=None, ge=0)


class AddonCreate(BaseModel):
    category_id: str
    name: str = Field(min_length=2, max_length=60)

class AddonPatch(BaseModel):
    available: bool
