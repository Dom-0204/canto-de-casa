"""Store-level settings (open/closed, WhatsApp) with admin update payload."""

from datetime import datetime

from pydantic import BaseModel


class StoreSettings(BaseModel):
    id: str = "store"
    open: bool = True
    whatsapp: str = ""
    updated_at: datetime | None = None


class SettingsUpdate(BaseModel):
    open: bool | None = None
    whatsapp: str | None = None
