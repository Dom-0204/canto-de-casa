"""Métricas do dashboard operacional e visão leve de clientes (agregações de pedidos)."""

from datetime import datetime

from pydantic import BaseModel


class TopProduct(BaseModel):
    name: str
    qty: int
    revenue: float


class DashboardData(BaseModel):
    today_revenue: float = 0.0
    today_orders: int = 0
    avg_ticket: float = 0.0
    pending_count: int = 0
    preparing_count: int = 0
    ready_count: int = 0
    top_products: list[TopProduct] = []
    paused_products: list[str] = []


class CustomerEntry(BaseModel):
    phone: str
    name: str
    orders_count: int
    total_spent: float
    last_order: datetime
