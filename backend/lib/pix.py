"""Static Pix "copia e cola" (BR Code EMV) payload generator + QR SVG rendering.

No external gateway: the payload carries the PIX_KEY from env plus the order
amount and txid, and the CRC16 makes bank apps accept it as-is.
"""

import os
import unicodedata

from qrcode import QRCode
from qrcode.image.svg import SvgPathImage


def _f(field_id: str, value: str) -> str:
    return f"{field_id}{len(value):02d}{value}"


def _crc16(payload: str) -> str:
    crc = 0xFFFF
    for byte in payload.encode("utf-8"):
        crc ^= byte << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) if crc & 0x8000 else (crc << 1)
            crc &= 0xFFFF
    return f"{crc:04X}"


def _clean(text: str) -> str:
    normalized = unicodedata.normalize("NFD", text)
    without = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    return "".join(ch for ch in without.upper() if ch.isalnum() or ch in " @-.")


def pix_payload(amount: float, txid: str) -> str:
    key = os.environ.get("PIX_KEY", "pix@cantodecasa.com.br")
    name = _clean(os.environ.get("PIX_MERCHANT", "CANTO DE CASA"))[:25]
    city = _clean(os.environ.get("PIX_CITY", "SAO PAULO"))[:15]
    merchant = _f("00", "BR.GOV.BCB.PIX") + _f("01", key)
    tid = "".join(ch for ch in txid.upper() if ch.isalnum())[:25] or "***"
    payload = (
        _f("00", "01")
        + _f("01", "12")
        + _f("26", merchant)
        + _f("52", "0000")
        + _f("53", "986")
        + _f("54", f"{amount:.2f}")
        + _f("58", "BR")
        + _f("59", name)
        + _f("60", city)
        + _f("62", _f("05", tid))
        + "6304"
    )
    return payload + _crc16(payload)


def pix_svg(payload: str) -> str:
    qr = QRCode(image_factory=SvgPathImage, border=2)
    qr.add_data(payload)
    qr.make(fit=True)
    img = qr.make_image()
    data = img.to_string()
    return data.decode("utf-8") if isinstance(data, bytes) else str(data)
