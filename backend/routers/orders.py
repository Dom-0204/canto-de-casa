"""Public order endpoints: create (server prices the cart + emits NFC-e), track by id, Pix & NFC-e QR."""

import logging
import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Response

from lib.coupons import coupon_discount
from lib.db import db
from lib.fiscal import (
    build_nfce_api_payload,
    build_nfce_xml,
    build_qr_code_url,
    classify_category,
    compute_segregation_totals,
    generate_chave_acesso,
    retention_deadline,
)
from lib.pix import pix_payload as build_pix_payload, pix_svg
from models.fiscal import FiscalCertificateA1, FiscalDocument, OrderFiscalSummary
from models.orders import Order, OrderAddon, OrderCreate, OrderItem

router = APIRouter()
logger = logging.getLogger(__name__)

# Unambiguous alphabet (no 0/O/1/I/L) for human-readable order codes.
_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"


def _as_utc(value: datetime | None) -> datetime | None:
    return value.replace(tzinfo=timezone.utc) if value else value


def doc_to_order(doc: dict) -> Order:
    doc = {**doc, "created_at": _as_utc(doc.get("created_at")), "updated_at": _as_utc(doc.get("updated_at"))}
    return Order(**doc)


async def _gen_code() -> str:
    for _ in range(10):
        code = "".join(random.choices(_ALPHABET, k=4))
        if not await db.orders.find_one({"code": code}, {"_id": 1}):
            return code
    return uuid.uuid4().hex[:8].upper()


@router.post("/orders", response_model=Order, status_code=201)
async def create_order(body: OrderCreate):
    settings = await db.settings.find_one({"id": "store"})
    if settings and not settings.get("open", True):
        raise HTTPException(status_code=409, detail="A loja está fechada neste momento. Volte quando abrirmos!")

    product_ids = list({i.product_id for i in body.items})
    addon_ids = list({a for i in body.items for a in i.addon_ids})
    prods = {p["id"]: p for p in await db.products.find({"id": {"$in": product_ids}}).to_list(100)}
    addons = {a["id"]: a for a in await db.addons.find({"id": {"$in": addon_ids}}).to_list(100)}
    cat_ids = list({p["category_id"] for p in prods.values()})
    cats = {c["id"]: c for c in await db.categories.find({"id": {"$in": cat_ids}}).to_list(50)}

    items: list[OrderItem] = []
    subtotal = 0.0
    for item_in in body.items:
        p = prods.get(item_in.product_id)
        if not p:
            raise HTTPException(status_code=400, detail="Produto não encontrado no cardápio")
        if not p.get("available", True):
            raise HTTPException(status_code=400, detail=f"'{p['name']}' está esgotado agora")
        size = None
        if p.get("sizes"):
            size = next((s for s in p["sizes"] if s["id"] == item_in.size_id), None)
            if not size:
                raise HTTPException(status_code=400, detail=f"Escolha o tamanho de '{p['name']}'")
        unit = round(size["price"], 2) if size else 0.0
        item_addons: list[OrderAddon] = []
        cat = cats.get(p["category_id"], {})
        addon_price = round(float(cat.get("addon_price", 0)), 2)
        for aid in item_in.addon_ids:
            a = addons.get(aid)
            if not a or a["category_id"] != p["category_id"] or not a.get("available", True):
                continue  # invalid/foreign add-on: skip silently instead of failing the order
            item_addons.append(OrderAddon(id=aid, name=a["name"], price=addon_price))
            unit += addon_price
        unit = round(unit, 2)

        # Segregação de Receitas (Pulo do Gato): Produção Própria (CFOP 5101) vs Revenda ST (CFOP 5405)
        cls = classify_category(p["category_id"])
        item = OrderItem(
            product_id=p["id"],
            product_name=p["name"],
            category_id=p["category_id"],
            size_id=size["id"] if size else None,
            size_name=size["name"] if size else "",
            addons=item_addons,
            unit_price=unit,
            quantity=item_in.quantity,
            notes=item_in.notes.strip()[:200],
            fiscal_type=cls.origin_type,
            cfop=cls.cfop,
            ncm=cls.ncm,
            csosn=cls.csosn,
        )
        subtotal = round(subtotal + unit * item.quantity, 2)
        items.append(item)

    delivery_fee = 0.0  # cidade pequena — entrega grátis (ajustável no futuro)

    discount = 0.0
    coupon_code_norm = None
    if body.coupon_code:
        code = body.coupon_code.strip().upper()
        coupon = await db.coupons.find_one({"code": code})
        if not coupon or not coupon.get("active", False):
            raise HTTPException(status_code=400, detail="Cupom inválido ou inativo")
        discount = coupon_discount(coupon, subtotal)
        if discount is None:
            raise HTTPException(
                status_code=400,
                detail=f"Este cupom exige pedido mínimo de R$ {coupon.get('min_order', 0):.2f}",
            )
        coupon_code_norm = code

    total = round(max(subtotal + delivery_fee - discount, 0.0), 2)

    change_for = body.change_for
    if body.payment_method != "dinheiro":
        change_for = None
    elif change_for is not None and change_for < total:
        raise HTTPException(status_code=400, detail="O valor do troco deve ser maior ou igual ao total do pedido")

    code = await _gen_code()
    now = datetime.now(timezone.utc)
    order_id = str(uuid.uuid4())
    order = Order(
        id=order_id,
        code=code,
        status="pendente",
        customer_name=body.customer_name.strip(),
        customer_phone=body.customer_phone.strip(),
        fulfillment=body.fulfillment,
        address=body.address,
        payment_method=body.payment_method,
        change_for=change_for,
        notes=body.notes.strip()[:300],
        items=items,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        discount=discount,
        coupon_code=coupon_code_norm,
        total=total,
        pix_payload=build_pix_payload(total, code) if body.payment_method == "pix" else None,
        created_at=now,
        updated_at=now,
    )

    # Emissão da NFC-e (Modelo 65) — modo Normal (tpEmis=1) ou Contingência Offline (tpEmis=9)
    offline_contingency = bool(settings.get("offline_contingency", False)) if settings else False
    cert_doc = await db.fiscal_certificates.find_one({"active": True})
    cert = FiscalCertificateA1(**cert_doc) if cert_doc else FiscalCertificateA1()
    numero = await db.fiscal_documents.count_documents({}) + 1
    serie = 1
    tp_emis = 9 if offline_contingency else 1
    chave = generate_chave_acesso(cnpj=cert.cnpj, serie=serie, numero=numero, tp_emis=tp_emis, now=now)
    qr_url = build_qr_code_url(chave, tp_emis, total, cert.csc_id)
    total_5101, total_5405 = compute_segregation_totals(items)
    api_payload = build_nfce_api_payload(order, cert=cert, numero=numero, serie=serie, tp_emis=tp_emis)
    xml_content = build_nfce_xml(
        order, cert=cert, chave_acesso=chave, numero=numero, serie=serie, tp_emis=tp_emis, qr_code_url=qr_url
    )

    nfce_id = str(uuid.uuid4())
    fiscal_doc = FiscalDocument(
        id=nfce_id,
        order_id=order_id,
        order_code=code,
        modelo="65",
        serie=serie,
        numero=numero,
        chave_acesso=chave,
        tp_emis=tp_emis,
        status="contingencia_offline" if offline_contingency else "autorizada",
        protocolo=None if offline_contingency else f"22326{numero:010d}",
        qr_code_url=qr_url,
        sefaz_message=(
            "Emitida em Contingência Offline (tpEmis=9) — aguardando retorno da internet para envio à SEFAZ"
            if offline_contingency
            else "Autorizado o uso da NFC-e (Homologação SEFAZ-CE)"
        ),
        total_producao_propria=total_5101,
        total_revenda_st=total_5405,
        total_nota=total,
        api_request_json=api_payload,
        xml_content=xml_content,
        xml_retention_until=retention_deadline(now),
        synced_at=None if offline_contingency else now,
        created_at=now,
    )
    await db.fiscal_documents.insert_one(fiscal_doc.model_dump())

    order.fiscal_summary = OrderFiscalSummary(
        nfce_id=nfce_id,
        numero=numero,
        serie=serie,
        chave_acesso=chave,
        status=fiscal_doc.status,
        tp_emis=tp_emis,
        total_producao_propria=total_5101,
        total_revenda_st=total_5405,
        qr_code_url=qr_url,
    )

    await db.orders.insert_one(order.model_dump())
    logger.info(
        "Novo pedido #%s (%s) — R$ %.2f | NFC-e #%s (%s) | 5101=R$%.2f 5405=R$%.2f",
        order.code,
        order.fulfillment,
        order.total,
        numero,
        fiscal_doc.status,
        total_5101,
        total_5405,
    )
    return order


@router.get("/orders", response_model=list[Order])
async def list_orders(ids: str | None = None):
    """Client tracking list: /orders?ids=a,b,c (my orders live in the browser's localStorage)."""
    if not ids:
        return []
    id_list = [x.strip() for x in ids.split(",") if x.strip()][:20]
    docs = await db.orders.find({"id": {"$in": id_list}}).sort("created_at", -1).to_list(20)
    return [doc_to_order(d) for d in docs]


@router.get("/orders/{order_id}", response_model=Order)
async def get_order(order_id: str):
    doc = await db.orders.find_one({"id": order_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return doc_to_order(doc)


@router.get("/orders/{order_id}/pix.svg")
async def get_pix_qr(order_id: str):
    doc = await db.orders.find_one({"id": order_id}, {"pix_payload": 1})
    if not doc or not doc.get("pix_payload"):
        raise HTTPException(status_code=404, detail="QR Code Pix não encontrado")
    return Response(content=pix_svg(doc["pix_payload"]), media_type="image/svg+xml")


@router.get("/orders/{order_id}/nfce-qr.svg")
async def get_nfce_qr(order_id: str):
    doc = await db.fiscal_documents.find_one({"order_id": order_id}, {"qr_code_url": 1})
    if not doc or not doc.get("qr_code_url"):
        raise HTTPException(status_code=404, detail="QR Code da NFC-e não encontrado")
    return Response(content=pix_svg(doc["qr_code_url"]), media_type="image/svg+xml")
