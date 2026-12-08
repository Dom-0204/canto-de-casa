"""Admin fiscal endpoints: NFC-e overview, offline contingency simulator, sync, A1 certificate, combo JSON."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pymongo import ReturnDocument

from lib.auth import require_roles
from lib.db import db
from lib.fiscal import build_nfce_api_payload
from models.fiscal import (
    CertificateUpdate,
    ContingencyToggle,
    FiscalCertificateA1,
    FiscalDocument,
    FiscalOverview,
)
from models.orders import Order, OrderItem

router = APIRouter(dependencies=[Depends(require_roles("dono"))])


def _as_utc(value: datetime | None) -> datetime | None:
    return value.replace(tzinfo=timezone.utc) if value else value


def _doc_to_fiscal(doc: dict) -> FiscalDocument:
    doc = {
        **doc,
        "created_at": _as_utc(doc.get("created_at")),
        "xml_retention_until": _as_utc(doc.get("xml_retention_until")),
        "synced_at": _as_utc(doc.get("synced_at")),
    }
    return FiscalDocument(**doc)


@router.get("/admin/fiscal/overview", response_model=FiscalOverview)
async def fiscal_overview():
    settings = await db.settings.find_one({"id": "store"})
    offline = bool(settings.get("offline_contingency", False)) if settings else False

    cert_doc = await db.fiscal_certificates.find_one({"active": True})
    cert = FiscalCertificateA1(**cert_doc) if cert_doc else FiscalCertificateA1()

    raw_docs = await db.fiscal_documents.find().sort("created_at", -1).to_list(100)
    docs = [_doc_to_fiscal(d) for d in raw_docs]

    pending_sync = sum(1 for d in docs if d.status == "contingencia_offline")
    authorized = sum(1 for d in docs if d.status == "autorizada")
    total_5101 = round(sum(d.total_producao_propria for d in docs), 2)
    total_5405 = round(sum(d.total_revenda_st for d in docs), 2)

    return FiscalOverview(
        offline_contingency=offline,
        certificate=cert,
        documents=docs,
        pending_sync_count=pending_sync,
        authorized_count=authorized,
        total_cfop_5101=total_5101,
        total_cfop_5405=total_5405,
    )


@router.post("/admin/fiscal/contingency")
async def toggle_contingency(body: ContingencyToggle):
    now = datetime.now(timezone.utc)
    await db.settings.update_one(
        {"id": "store"},
        {"$set": {"offline_contingency": body.offline_contingency, "updated_at": now}},
        upsert=True,
    )
    return {"offline_contingency": body.offline_contingency}


@router.post("/admin/fiscal/sync")
async def sync_offline_notes():
    """Sincroniza todas as NFC-e emitidas em contingência offline (tpEmis=9) com a SEFAZ."""
    now = datetime.now(timezone.utc)
    pending = await db.fiscal_documents.find({"status": "contingencia_offline"}).to_list(200)
    synced_count = 0
    for doc in pending:
        protocolo = f"22326{doc.get('numero', 1):010d}"
        await db.fiscal_documents.update_one(
            {"id": doc["id"]},
            {
                "$set": {
                    "status": "autorizada",
                    "protocolo": protocolo,
                    "sefaz_message": "Sincronizada após contingência offline — Autorizado o uso da NFC-e",
                    "synced_at": now,
                }
            },
        )
        await db.orders.update_one(
            {"id": doc["order_id"]},
            {"$set": {"fiscal_summary.status": "autorizada", "updated_at": now}},
        )
        synced_count += 1
    return {"synced_count": synced_count}


@router.put("/admin/fiscal/certificate", response_model=FiscalCertificateA1)
async def update_certificate(body: CertificateUpdate):
    now = datetime.now(timezone.utc)
    cnpj_digits = "".join(ch for ch in body.cnpj if ch.isdigit())
    doc = await db.fiscal_certificates.find_one_and_update(
        {"id": "default-a1"},
        {
            "$set": {
                "cnpj": cnpj_digits,
                "razao_social": body.razao_social.strip().upper(),
                "inscricao_estadual": body.inscricao_estadual.strip(),
                "uf": body.uf.strip().upper(),
                "ambiente": body.ambiente,
                "csc_id": body.csc_id.strip().zfill(6),
                "subject_cn": f"{body.razao_social.strip().upper()}:{cnpj_digits}",
                "active": True,
                "updated_at": now,
            }
        },
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return FiscalCertificateA1(**doc)


@router.get("/admin/fiscal/combo-example")
async def combo_example_json():
    """Retorna o JSON de requisição simulando um combo (1 lanche + 1 bebida) para API fiscal."""
    cert_doc = await db.fiscal_certificates.find_one({"active": True})
    cert = FiscalCertificateA1(**cert_doc) if cert_doc else FiscalCertificateA1()
    now = datetime.now(timezone.utc)
    sample_order = Order(
        id="combo-exemplo",
        code="CMB1",
        status="pendente",
        customer_name="Cliente Balcão",
        customer_phone="88999990000",
        fulfillment="retirada",
        payment_method="pix",
        items=[
            OrderItem(
                product_id="pastel-moda",
                product_name="Pastel Moda da Casa",
                category_id="pasteis",
                size_id="pastel-moda-u",
                size_name="Único",
                unit_price=10.00,
                quantity=1,
                fiscal_type="producao_propria",
                cfop="5101",
                ncm="19059090",
                csosn="102",
            ),
            OrderItem(
                product_id="refri-lata",
                product_name="Refrigerante Lata",
                category_id="bebidas",
                size_id="refri-lata-u",
                size_name="Único",
                unit_price=6.00,
                quantity=1,
                fiscal_type="revenda_st",
                cfop="5405",
                ncm="22021000",
                csosn="500",
            ),
        ],
        subtotal=16.00,
        delivery_fee=0.0,
        discount=0.0,
        total=16.00,
        created_at=now,
        updated_at=now,
    )
    return build_nfce_api_payload(sample_order, cert=cert, numero=101, serie=1, tp_emis=1)
