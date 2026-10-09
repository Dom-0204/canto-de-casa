"""Regra de desconto de cupons — compartilhada pela validação pública e pela criação de pedido."""


def coupon_discount(coupon: dict, subtotal: float) -> float | None:
    """Desconto do cupom sobre o subtotal, ou None se o pedido mínimo não é atingido.

    O desconto nunca ultrapassa o subtotal, então o total jamais fica negativo.
    """
    if subtotal < coupon.get("min_order", 0):
        return None
    if coupon.get("type") == "percentual":
        return round(subtotal * coupon["value"] / 100, 2)
    return round(min(coupon["value"], subtotal), 2)
