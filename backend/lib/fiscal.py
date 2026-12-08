"""Fiscal engine: CFOP 5101 vs 5405 segregation, NFC-e (Model 65) key/XML/JSON builders."""

import hashlib
import os
import random
from datetime import datetime, timedelta, timezone
from html import escape
from typing import Any

from models.fiscal import FiscalCertificateA1, FiscalClassification
from models.orders import Order, OrderItem

# Categorias de revenda com Substituição Tributária (CFOP 5405)
ST_RESALE_CATEGORIES = {"bebidas"}

DEFAULT_PRODUCAO_PROPRIA = FiscalClassification(
    origin_type="producao_propria",
    cfop="5101",
    ncm="19059090",
    csosn="102",
    cest=None,
    description="Venda de produção do estabelecimento (alimento preparado na hora)",
)

DEFAULT_REVENDA_ST = FiscalClassification(
    origin_type="revenda_st",
    cfop="5405",
    ncm="22021000",
    csosn="500",
    cest="0300700",
    description="Venda de mercadoria adquirida com Substituição Tributária",
)


def classify_category(category_id: str) -> FiscalClassification:
    """Segrega receitas: bebidas industrializadas vão para CFOP 5405 (ST); preparo próprio vai para CFOP 5101."""
    if category_id in ST_RESALE_CATEGORIES:
        return DEFAULT_REVENDA_ST
    return DEFAULT_PRODUCAO_PROPRIA


def _mod11_dv(digits: str) -> str:
    weight = 2
    total = 0
    for ch in reversed(digits):
        total += int(ch) * weight
        weight = 2 if weight == 9 else weight + 1
    remainder = total % 11
    dv = 0 if remainder in (0, 1) else 11 - remainder
    return str(dv)


def generate_chave_acesso(
    *,
    uf_code: str = "23",  # 23 = Ceará
    cnpj: str = "12345678000199",
    serie: int = 1,
    numero: int = 1,
    tp_emis: int = 1,
    now: datetime | None = None,
) -> str:
    """Gera chave de acesso NFC-e (Modelo 65) com 44 dígitos válidos pelo módulo 11."""
    dt = now or datetime.now(timezone.utc)
    aamm = dt.strftime("%y%m")
    cnpj_digits = "".join(ch for ch in cnpj if ch.isdigit()).zfill(14)[:14]
    c_nf = f"{random.randint(10000000, 99999999)}"
    base = f"{uf_code}{aamm}{cnpj_digits}65{serie:03d}{numero:09d}{tp_emis}{c_nf}"
    return base + _mod11_dv(base)


def build_qr_code_url(chave_acesso: str, tp_emis: int, total: float, csc_id: str = "000001") -> str:
    """Monta URL oficial do QR Code NFC-e v2 (SEFAZ-CE homologação)."""
    tp_amb = "2"  # homologação
    payload = f"{chave_acesso}|2|{tp_amb}|{csc_id}"
    if tp_emis == 9:
        digest = hashlib.sha1(payload.encode("utf-8")).hexdigest().upper()
        return f"https://nfceh.sefaz.ce.gov.br/pages/ShowNFCe.html?p={chave_acesso}|2|{tp_amb}|{datetime.now(timezone.utc).day:02d}|{total:.2f}|{digest}"
    digest = hashlib.sha1(payload.encode("utf-8")).hexdigest().upper()
    return f"https://nfceh.sefaz.ce.gov.br/pages/ShowNFCe.html?p={chave_acesso}|2|{tp_amb}|{int(csc_id)}|{digest}"


def _payment_code_sefaz(payment_method: str) -> str:
    return {
        "dinheiro": "01",
        "cartao_credito": "03",
        "cartao_debito": "04",
        "pix": "17",
    }.get(payment_method, "99")


def build_nfce_api_payload(
    order: Order,
    *,
    cert: FiscalCertificateA1,
    numero: int,
    serie: int,
    tp_emis: int,
) -> dict[str, Any]:
    """Monta JSON de requisição padrão API fiscal (Focus NFe / Nuvem Fiscal) com segregação CFOP 5101/5405."""
    items_payload = []
    for idx, item in enumerate(order.items, start=1):
        cls = classify_category(item.category_id or "")
        cfop = item.cfop or cls.cfop
        ncm = item.ncm or cls.ncm
        csosn = item.csosn or cls.csosn
        valor_bruto = round(item.unit_price * item.quantity, 2)
        item_obj: dict[str, Any] = {
            "numero_item": idx,
            "codigo_produto": item.product_id,
            "descricao": f"{item.product_name}{f' ({item.size_name})' if item.size_name else ''}",
            "origem_tributaria": item.fiscal_type or cls.origin_type,
            "cfop": cfop,
            "codigo_ncm": ncm,
            "unidade_comercial": "UN",
            "quantidade_comercial": item.quantity,
            "valor_unitario_comercial": round(item.unit_price, 2),
            "valor_bruto": valor_bruto,
            "icms_situacao_tributaria": csosn,
            "icms_origem": "0",
            # Campos preparados para Reforma Tributária (CBS/IBS)
            "cbs_aliquota_estimada": 0.009,
            "ibs_aliquota_estimada": 0.001,
        }
        if cfop == "5405" and cls.cest:
            item_obj["cest"] = cls.cest
        items_payload.append(item_obj)

    return {
        "provedor_integracao": "Focus NFe / Nuvem Fiscal (Simulado)",
        "modelo": "65",
        "serie": serie,
        "numero": numero,
        "natureza_operacao": "VENDA AO CONSUMIDOR",
        "forma_emissao": str(tp_emis),  # "1" = Normal, "9" = Contingência Offline
        "justificativa_contingencia": (
            "Falha de conectividade local / indisponibilidade temporária SEFAZ" if tp_emis == 9 else None
        ),
        "data_emissao": order.created_at.isoformat(),
        "tipo_documento": "1",
        "finalidade_emissao": "1",
        "presenca_comprador": "4" if order.fulfillment == "entrega" else "1",
        "cnpj_emitente": cert.cnpj,
        "nome_emitente": cert.razao_social,
        "uf_emitente": cert.uf,
        "consumidor_final": "1",
        "nome_destinatario": order.customer_name,
        "telefone_destinatario": order.customer_phone,
        "items": items_payload,
        "valor_desconto": round(order.discount, 2),
        "valor_total": round(order.total, 2),
        "formas_pagamento": [
            {
                "forma_pagamento": _payment_code_sefaz(order.payment_method),
                "valor_pagamento": round(order.total, 2),
            }
        ],
    }


def build_nfce_xml(
    order: Order,
    *,
    cert: FiscalCertificateA1,
    chave_acesso: str,
    numero: int,
    serie: int,
    tp_emis: int,
    qr_code_url: str,
) -> str:
    """Gera XML NFC-e 4.00 para guarda obrigatória de 5 anos."""
    det_blocks = []
    for idx, item in enumerate(order.items, start=1):
        cls = classify_category(item.category_id or "")
        cfop = item.cfop or cls.cfop
        ncm = item.ncm or cls.ncm
        csosn = item.csosn or cls.csosn
        v_prod = round(item.unit_price * item.quantity, 2)
        icms_tag = (
            f"<ICMSSN500><orig>0</orig><CSOSN>{csosn}</CSOSN></ICMSSN500>"
            if csosn == "500"
            else f"<ICMSSN102><orig>0</orig><CSOSN>{csosn}</CSOSN></ICMSSN102>"
        )
        det_blocks.append(
            f"""    <det nItem="{idx}">
      <prod>
        <cProd>{escape(item.product_id)}</cProd>
        <xProd>{escape(item.product_name)}</xProd>
        <NCM>{ncm}</NCM>
        <CFOP>{cfop}</CFOP>
        <uCom>UN</uCom>
        <qCom>{item.quantity:.4f}</qCom>
        <vUnCom>{item.unit_price:.2f}</vUnCom>
        <vProd>{v_prod:.2f}</vProd>
      </prod>
      <imposto>
        <ICMS>{icms_tag}</ICMS>
      </imposto>
    </det>"""
        )

    dets = "\n".join(det_blocks)
    dh_emi = order.created_at.isoformat()
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<NFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <infNFe Id="NFe{chave_acesso}" versao="4.00">
    <ide>
      <cUF>23</cUF>
      <natOp>VENDA AO CONSUMIDOR</natOp>
      <mod>65</mod>
      <serie>{serie}</serie>
      <nNF>{numero}</nNF>
      <dhEmi>{dh_emi}</dhEmi>
      <tpNF>1</tpNF>
      <tpEmis>{tp_emis}</tpEmis>
      <tpAmb>{2 if cert.ambiente == "homologacao" else 1}</tpAmb>
    </ide>
    <emit>
      <CNPJ>{cert.cnpj}</CNPJ>
      <xNome>{escape(cert.razao_social)}</xNome>
      <IE>{cert.inscricao_estadual}</IE>
      <CRT>1</CRT>
    </emit>
{dets}
    <total>
      <ICMSTot>
        <vProd>{order.subtotal:.2f}</vProd>
        <vDesc>{order.discount:.2f}</vDesc>
        <vNF>{order.total:.2f}</vNF>
      </ICMSTot>
    </total>
    <pag>
      <detPag>
        <tPag>{_payment_code_sefaz(order.payment_method)}</tPag>
        <vPag>{order.total:.2f}</vPag>
      </detPag>
    </pag>
  </infNFe>
  <infNFeSupl>
    <qrCode>{escape(qr_code_url)}</qrCode>
  </infNFeSupl>
</NFe>"""


def compute_segregation_totals(items: list[OrderItem]) -> tuple[float, float]:
    """Retorna (total_producao_propria_5101, total_revenda_st_5405)."""
    total_5101 = 0.0
    total_5405 = 0.0
    for item in items:
        line_total = round(item.unit_price * item.quantity, 2)
        if item.cfop == "5405" or item.fiscal_type == "revenda_st":
            total_5405 = round(total_5405 + line_total, 2)
        else:
            total_5101 = round(total_5101 + line_total, 2)
    return total_5101, total_5405


def retention_deadline(created_at: datetime) -> datetime:
    """Prazo legal de guarda do XML fiscal: 5 anos."""
    return created_at + timedelta(days=365 * 5 + 1)
