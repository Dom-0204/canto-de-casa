"""Fiscal models for NFC-e (Modelo 65), CFOP segregation, A1 certificate, and 5-year XML storage."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

FiscalOrigin = Literal["producao_propria", "revenda_st"]
NfceStatus = Literal["autorizada", "contingencia_offline", "rejeitada"]


class FiscalClassification(BaseModel):
    origin_type: FiscalOrigin
    cfop: str
    ncm: str
    csosn: str
    cest: str | None = None
    description: str


class OrderFiscalSummary(BaseModel):
    nfce_id: str | None = None
    numero: int | None = None
    serie: int = 1
    chave_acesso: str | None = None
    status: NfceStatus = "autorizada"
    tp_emis: int = 1  # 1 = Normal, 9 = Contingência Offline
    total_producao_propria: float = 0.0  # CFOP 5101
    total_revenda_st: float = 0.0  # CFOP 5405
    qr_code_url: str | None = None


class FiscalCertificateA1(BaseModel):
    id: str = "default-a1"
    cnpj: str = "12345678000199"
    razao_social: str = "PASTELARIA CANTO DE CASA LTDA"
    inscricao_estadual: str = "061234567"
    uf: str = "CE"
    regime_tributario: str = "Simples Nacional"
    ambiente: Literal["homologacao", "producao"] = "homologacao"
    csc_id: str = "000001"
    csc_token_masked: str = "****-****-****-8F2A"
    serial_number: str = "4A91B2C3D4E5F601"
    subject_cn: str = "PASTELARIA CANTO DE CASA LTDA:12345678000199"
    valid_from: str = "2026-01-15"
    valid_until: str = "2027-01-15"
    active: bool = True
    updated_at: datetime | None = None


class CertificateUpdate(BaseModel):
    cnpj: str = Field(min_length=14, max_length=18)
    razao_social: str = Field(min_length=3, max_length=120)
    inscricao_estadual: str = Field(min_length=5, max_length=20)
    uf: str = Field(min_length=2, max_length=2)
    ambiente: Literal["homologacao", "producao"] = "homologacao"
    csc_id: str = Field(min_length=1, max_length=10)


class FiscalDocument(BaseModel):
    id: str
    order_id: str
    order_code: str
    modelo: str = "65"  # NFC-e
    serie: int = 1
    numero: int
    chave_acesso: str
    tp_emis: int = 1  # 1 = Normal, 9 = Contingência Offline
    status: NfceStatus
    protocolo: str | None = None
    qr_code_url: str
    sefaz_message: str
    total_producao_propria: float = 0.0
    total_revenda_st: float = 0.0
    total_nota: float = 0.0
    api_request_json: dict[str, Any] = Field(default_factory=dict)
    xml_content: str = ""
    xml_retention_until: datetime
    synced_at: datetime | None = None
    created_at: datetime


class ContingencyToggle(BaseModel):
    offline_contingency: bool


class FiscalOverview(BaseModel):
    offline_contingency: bool
    certificate: FiscalCertificateA1
    documents: list[FiscalDocument]
    pending_sync_count: int
    authorized_count: int
    total_cfop_5101: float
    total_cfop_5405: float
