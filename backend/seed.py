"""Idempotent seed for Canto de Casa: categories, products (sizes), add-ons, store settings.

Run: cd /app/backend && python seed.py
Safe to re-run — upserts by id; store settings use $setOnInsert so admin edits survive reseeds.
"""

import asyncio
import os

from lib.db import db, ensure_indexes

IMG_PASTEL = "https://images.pexels.com/photos/6054485/pexels-photo-6054485.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
IMG_PASTEL_COMBO = "https://images.pexels.com/photos/15010282/pexels-photo-15010282.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
IMG_PIZZA_QUEIJO = "https://images.unsplash.com/photo-1520201163981-8cc95007dd2a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHw0fHxhcnRpc2FuJTIwcGl6emElMjBzbGljZSUyMGNoZWVzZXxlbnwwfHx8fDE3ODU0NTgzMDV8MA&ixlib=rb-4.1.0&q=85"
IMG_PIZZA_CALABRESA = "https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODF8MHwxfHNlYXJjaHwyfHxhcnRpc2FuJTIwcGl6emElMjBzbGljZSUyMGNoZWVzZXxlbnwwfHx8fDE3ODU0NTgzMDV8MA&ixlib=rb-4.1.0&q=85"
IMG_ESFIHA = "https://images.pexels.com/photos/36933437/pexels-photo-36933437.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
IMG_ESFIHA_COMBO = "https://images.pexels.com/photos/36933440/pexels-photo-36933440.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"

CATEGORIES = [
    {"id": "pasteis", "name": "Pastéis", "addon_price": 2.0, "sort_order": 1},
    {"id": "pizzas", "name": "Pizzas", "addon_price": 4.0, "sort_order": 2},
    {"id": "esfihas", "name": "Esfihas", "addon_price": 2.0, "sort_order": 3},
    {"id": "bebidas", "name": "Bebidas", "addon_price": 0.0, "sort_order": 4},
    {"id": "doces", "name": "Doces", "addon_price": 0.0, "sort_order": 5},
]


def _single(pid: str, price: float, name: str = "Único") -> list[dict]:
    return [{"id": f"{pid}-u", "name": name, "price": price}]


def _pizza_sizes(pid: str, media: float, grande: float) -> list[dict]:
    return [
        {"id": f"{pid}-m", "name": "Média (6 fatias)", "price": media},
        {"id": f"{pid}-g", "name": "Grande (8 fatias)", "price": grande},
    ]


PRODUCTS = [
    # Pizzas
    {"id": "pizza-calabresa", "category_id": "pizzas", "name": "Pizza de Calabresa",
     "description": "Molho de tomate pelati caseiro, calabresa defumada em fatias, cebola roxa e orégano.",
     "image": IMG_PIZZA_CALABRESA, "sizes": _pizza_sizes("pizza-calabresa", 35.0, 40.0), "available": True, "sort_order": 1},
    {"id": "pizza-mussarela", "category_id": "pizzas", "name": "Pizza de Mussarela",
     "description": "Molho artesanal, mussarela derretida, azeitonas fatiadas e orégano na medida.",
     "image": IMG_PIZZA_QUEIJO, "sizes": _pizza_sizes("pizza-mussarela", 32.0, 37.0), "available": True, "sort_order": 2},
    {"id": "pizza-portuguesa", "category_id": "pizzas", "name": "Pizza Portuguesa",
     "description": "Presunto, ovo, cebola, ervilha, azeitona e muita mussarela. A clássica de sempre.",
     "image": IMG_PIZZA_QUEIJO, "sizes": _pizza_sizes("pizza-portuguesa", 39.0, 45.0), "available": True, "sort_order": 3},
    {"id": "pizza-frango-catupiry", "category_id": "pizzas", "name": "Pizza de Frango com Catupiry",
     "description": "Frango desfiado temperado no alho e óleo com catupiry cremoso por cima.",
     "image": IMG_PIZZA_CALABRESA, "sizes": _pizza_sizes("pizza-frango-catupiry", 38.0, 44.0), "available": True, "sort_order": 4},
    # Pastéis
    {"id": "pastel-carne-queijo", "category_id": "pasteis", "name": "Pastel de Carne com Queijo",
     "description": "Massa artesanal super crocante, recheio farto de carne moída temperada e queijo derretido.",
     "image": IMG_PASTEL, "sizes": _single("pastel-carne-queijo", 16.0), "available": True, "sort_order": 1},
    {"id": "pastel-queijo", "category_id": "pasteis", "name": "Pastel de Queijo",
     "description": "O clássico que nunca falha: queijo mussarela derretendo na massa crocante.",
     "image": IMG_PASTEL_COMBO, "sizes": _single("pastel-queijo", 14.0), "available": True, "sort_order": 2},
    {"id": "pastel-pizza", "category_id": "pasteis", "name": "Pastel de Pizza",
     "description": "Queijo, presunto, tomate e orégano — a pizza em formato de pastel.",
     "image": IMG_PASTEL, "sizes": _single("pastel-pizza", 16.0), "available": True, "sort_order": 3},
    {"id": "pastel-frango-catupiry", "category_id": "pasteis", "name": "Pastel de Frango com Catupiry",
     "description": "Frango desfiado bem temperado com catupiry cremoso.",
     "image": IMG_PASTEL_COMBO, "sizes": _single("pastel-frango-catupiry", 17.0), "available": True, "sort_order": 4},
    {"id": "pastel-camarao", "category_id": "pasteis", "name": "Pastel de Camarão",
     "description": "Camarão salteado no alho e óleo com requeijão cremoso.",
     "image": IMG_PASTEL, "sizes": _single("pastel-camarao", 19.0), "available": True, "sort_order": 5},
    # Esfihas
    {"id": "esfiha-carne", "category_id": "esfihas", "name": "Esfiha Aberta de Carne",
     "description": "Massa fofinha e dourada, carne temperada com tomate, cebola e limão espremido na hora.",
     "image": IMG_ESFIHA, "sizes": _single("esfiha-carne", 6.5), "available": True, "sort_order": 1},
    {"id": "esfiha-frango", "category_id": "esfihas", "name": "Esfiha Aberta de Frango",
     "description": "Frango desfiado com catupiry, cebola dourada e azeite.",
     "image": IMG_ESFIHA_COMBO, "sizes": _single("esfiha-frango", 6.5), "available": True, "sort_order": 2},
    {"id": "esfiha-queijo", "category_id": "esfihas", "name": "Esfiha Aberta de Queijo",
     "description": "Mussarela gratinada com orégano por cima.",
     "image": IMG_ESFIHA, "sizes": _single("esfiha-queijo", 7.0), "available": True, "sort_order": 3},
    {"id": "esfiha-carne-queijo", "category_id": "esfihas", "name": "Esfiha Aberta de Carne com Queijo",
     "description": "A carne tradicional com uma camada generosa de queijo gratinado.",
     "image": IMG_ESFIHA_COMBO, "sizes": _single("esfiha-carne-queijo", 7.5), "available": True, "sort_order": 4},
    # Bebidas
    {"id": "coca-lata", "category_id": "bebidas", "name": "Coca-Cola Lata 350ml",
     "description": "Geladinha.", "image": None, "sizes": _single("coca-lata", 6.0), "available": True, "sort_order": 1},
    {"id": "guarana-lata", "category_id": "bebidas", "name": "Guaraná Lata 350ml",
     "description": "Geladinha.", "image": None, "sizes": _single("guarana-lata", 5.5), "available": True, "sort_order": 2},
    {"id": "suco-laranja", "category_id": "bebidas", "name": "Suco de Laranja 500ml",
     "description": "Natural, feito na hora, sem açúcar.", "image": None,
     "sizes": _single("suco-laranja", 9.0), "available": True, "sort_order": 3},
    {"id": "agua-500ml", "category_id": "bebidas", "name": "Água Mineral 500ml",
     "description": "Com ou sem gás.", "image": None, "sizes": _single("agua-500ml", 4.0), "available": True, "sort_order": 4},
    # Doces
    {"id": "pastel-banana", "category_id": "doces", "name": "Pastel de Banana com Canela",
     "description": "Banana caramelizada com canela e açúcar na massa crocante.",
     "image": IMG_PASTEL_COMBO, "sizes": _single("pastel-banana", 13.0), "available": True, "sort_order": 1},
    {"id": "pastel-chocolate", "category_id": "doces", "name": "Pastel de Chocolate com Morango",
     "description": "Chocolate derretido com morango fresco.", "image": IMG_PASTEL,
     "sizes": _single("pastel-chocolate", 15.0), "available": True, "sort_order": 2},
]

ADDONS = [
    # Pizzas — R$ 4,00 cada (regra da categoria)
    {"id": "borda-catupiry", "category_id": "pizzas", "name": "Borda Recheada de Catupiry", "available": True},
    {"id": "borda-cheddar", "category_id": "pizzas", "name": "Borda Recheada de Cheddar", "available": True},
    {"id": "mussarela-extra", "category_id": "pizzas", "name": "Mussarela Extra", "available": True},
    {"id": "bacon-cubos", "category_id": "pizzas", "name": "Bacon em Cubos", "available": True},
    # Pastéis — R$ 2,00 cada
    {"id": "catupiry", "category_id": "pasteis", "name": "Catupiry", "available": True},
    {"id": "bacon", "category_id": "pasteis", "name": "Bacon Crocante", "available": True},
    {"id": "ovo", "category_id": "pasteis", "name": "Ovo", "available": True},
    {"id": "queijo-extra", "category_id": "pasteis", "name": "Queijo Extra", "available": True},
    {"id": "azeitona", "category_id": "pasteis", "name": "Azeitona Extra", "available": True},
    # Esfihas — R$ 2,00 cada
    {"id": "queijo-gratinado", "category_id": "esfihas", "name": "Queijo Gratinado", "available": True},
    {"id": "catupiry-esfiha", "category_id": "esfihas", "name": "Catupiry", "available": True},
]

SETTINGS = {
    "id": "store",
    "open": True,
    "whatsapp": os.environ.get("STORE_WHATSAPP", "5511999999999"),
}


async def main() -> None:
    for c in CATEGORIES:
        await db.categories.update_one({"id": c["id"]}, {"$set": c}, upsert=True)
    for p in PRODUCTS:
        await db.products.update_one({"id": p["id"]}, {"$set": p}, upsert=True)
    for a in ADDONS:
        await db.addons.update_one({"id": a["id"]}, {"$set": a}, upsert=True)
    await db.settings.update_one({"id": "store"}, {"$setOnInsert": SETTINGS}, upsert=True)
    await ensure_indexes()
    counts = await db.command(
        {"aggregate": "products", "pipeline": [{"$count": "n"}], "cursor": {}}
    )
    print(f"Seed ok — {counts.get('firstBatch', [{}])[0].get('n', 0)} produtos no cardápio.")


if __name__ == "__main__":
    asyncio.run(main())
