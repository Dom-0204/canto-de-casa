"""Seed do cardápio REAL da Canto de Casa (extraído de ementa.pdf) + settings.

Run: cd /app/backend && python seed.py
Idempotente: upsert por id; itens legados do cardápio de exemplo são removidos.
Re-seedar restaura o cardápio original (preços/pausas editados no painel voltam ao padrão).
WhatsApp é sincronizado do env STORE_WHATSAPP a cada execução.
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
    {"id": "pasteis-gigantes", "name": "Pastéis Gigantes", "addon_price": 2.0, "sort_order": 1},
    {"id": "pasteis", "name": "Pastéis", "addon_price": 2.0, "sort_order": 2},
    {"id": "pizzas", "name": "Pizzas", "addon_price": 4.0, "sort_order": 3},
    {"id": "esfihas", "name": "Esfihas", "addon_price": 2.0, "sort_order": 4},
    {"id": "calzones", "name": "Calzones", "addon_price": 0.0, "sort_order": 5},
    {"id": "sucos", "name": "Sucos", "addon_price": 0.0, "sort_order": 6},
    {"id": "bebidas", "name": "Bebidas", "addon_price": 0.0, "sort_order": 7},
    {"id": "diversos", "name": "Diversos", "addon_price": 0.0, "sort_order": 8},
]


def _single(pid: str, price: float, name: str = "Único") -> list[dict]:
    return [{"id": f"{pid}-u", "name": name, "price": price}]


def _pizza_sizes(pid: str, media: float, grande: float) -> list[dict]:
    return [
        {"id": f"{pid}-m", "name": "Média (6 fatias)", "price": media},
        {"id": f"{pid}-g", "name": "Grande (8 fatias)", "price": grande},
    ]


def _pizza(pid: str, name: str, desc: str, media: float, grande: float, image: str | None, sort: int) -> dict:
    return {
        "id": pid, "category_id": "pizzas", "name": name, "description": desc,
        "image": image, "sizes": _pizza_sizes(pid, media, grande), "available": True, "sort_order": sort,
    }


def _pastel(pid: str, name: str, desc: str, price: float, image: str | None, sort: int, gigante: bool = False) -> dict:
    return {
        "id": pid, "category_id": "pasteis-gigantes" if gigante else "pasteis", "name": name,
        "description": desc, "image": image, "sizes": _single(pid, price), "available": True, "sort_order": sort,
    }


def _esfiha(pid: str, name: str, desc: str, price: float, image: str | None, sort: int) -> dict:
    return {
        "id": pid, "category_id": "esfihas", "name": name, "description": desc,
        "image": image, "sizes": _single(pid, price), "available": True, "sort_order": sort,
    }


def _calzone(pid: str, name: str, desc: str, price: float, sort: int) -> dict:
    return {
        "id": pid, "category_id": "calzones", "name": name, "description": desc,
        "image": IMG_ESFIHA_COMBO, "sizes": _single(pid, price), "available": True, "sort_order": sort,
    }


def _bebida(pid: str, name: str, desc: str, price: float, sort: int) -> dict:
    return {
        "id": pid, "category_id": "bebidas", "name": name, "description": desc,
        "image": None, "sizes": _single(pid, price), "available": True, "sort_order": sort,
    }


def _suco(pid: str, name: str, price: float, sort: int) -> dict:
    return {
        "id": pid, "category_id": "sucos", "name": name, "description": "Natural, feito na hora.",
        "image": None, "sizes": _single(pid, price), "available": True, "sort_order": sort,
    }


PRODUCTS = [
    # Pastéis Gigantes
    _pastel("pg-completo", "Gigante Completo", "Presunto, mussarela, frango, calabresa, tomate, cebola, milho, ervilha e catupiry.", 13.0, IMG_PASTEL_COMBO, 1, gigante=True),
    _pastel("pg-carne-de-sol", "Gigante de Carne de Sol", "Carne de sol e queijo ou catupiry.", 15.0, IMG_PASTEL, 2, gigante=True),
    _pastel("pg-carne-moida", "Gigante de Carne Moída", "Carne moída e mussarela.", 15.0, IMG_PASTEL_COMBO, 3, gigante=True),
    _pastel("pg-portuguesa", "Gigante Português", "Presunto, mussarela, cebola, ovo, ervilha e orégano.", 14.0, IMG_PASTEL, 4, gigante=True),
    # Pastéis
    _pastel("pastel-moda", "Pastel Moda da Casa", "Frango, presunto, mussarela, tomate, cebola, catupiry, calabresa, orégano e maionese.", 10.0, IMG_PASTEL_COMBO, 1),
    _pastel("pastel-carne-de-sol", "Pastel de Carne de Sol", "Carne de sol e mussarela.", 10.0, IMG_PASTEL, 2),
    _pastel("pastel-frango", "Pastel de Frango", "Frango com mussarela ou catupiry.", 8.0, IMG_PASTEL_COMBO, 3),
    _pastel("pastel-misto", "Pastel Misto", "Mussarela e presunto.", 7.0, IMG_PASTEL, 4),
    _pastel("pastel-pizza", "Pastel de Pizza", "Presunto, mussarela, milho verde, ervilha, ketchup e orégano.", 9.0, IMG_PASTEL_COMBO, 5),
    _pastel("pastel-portuguesa", "Pastel Português", "Presunto, ovo, cebola, milho verde, ervilha e mussarela.", 9.0, IMG_PASTEL, 6),
    _pastel("pastel-chocolate", "Pastel de Chocolate", "Chocolate ou chocolate com mussarela.", 8.0, IMG_PASTEL, 7),
    _pastel("pastel-romeu-julieta", "Pastel Romeu e Julieta", "Mussarela e goiabada.", 8.0, IMG_PASTEL_COMBO, 8),
    _pastel("pastel-carne-moida", "Pastel de Carne Moída", "Carne e mussarela.", 10.0, IMG_PASTEL, 9),
    _pastel("pastel-queijo", "Pastel de Queijo", "Mussarela.", 8.0, IMG_PASTEL_COMBO, 10),
    _pastel("pastel-calabresa", "Pastel de Calabresa", "Calabresa com mussarela.", 8.0, IMG_PASTEL, 11),
    # Pizzas
    _pizza("pizza-portuguesa", "Pizza Portuguesa", "Presunto, mussarela, cebola, ovo, ervilha, molho de pizza e orégano.", 35.0, 45.0, IMG_PIZZA_CALABRESA, 1),
    _pizza("pizza-mussarela", "Pizza de Mussarela", "Mussarela, azeitona e molho de pizza.", 34.0, 39.0, IMG_PIZZA_QUEIJO, 2),
    _pizza("pizza-mista", "Pizza Mista", "Presunto, mussarela, cebola, ovo, ervilha, molho de pizza e orégano.", 32.0, 40.0, IMG_PIZZA_CALABRESA, 3),
    _pizza("pizza-frango", "Pizza de Frango", "Frango, mussarela, azeitona, molho de pizza e orégano.", 35.0, 40.0, IMG_PIZZA_QUEIJO, 4),
    _pizza("pizza-carne-moida", "Pizza de Carne Moída", "Carne moída, mussarela, molho de pizza e orégano.", 39.0, 45.0, IMG_PIZZA_CALABRESA, 5),
    _pizza("pizza-carne-de-sol", "Pizza de Carne de Sol", "Carne de sol, mussarela, molho de pizza e orégano.", 39.0, 45.0, IMG_PIZZA_QUEIJO, 6),
    _pizza("pizza-calabresa", "Pizza de Calabresa", "Calabresa, mussarela, molho de pizza e orégano.", 35.0, 40.0, IMG_PIZZA_CALABRESA, 7),
    _pizza("pizza-moda-da-casa", "Pizza Moda da Casa", "Frango, calabresa, presunto, mussarela, ovo, legumes, verduras, catupiry e orégano.", 35.0, 45.0, IMG_PIZZA_QUEIJO, 8),
    _pizza("pizza-3-queijos", "Pizza de 3 Queijos", "Mussarela, catupiry, cheddar e molho de pizza.", 35.0, 40.0, IMG_PIZZA_CALABRESA, 9),
    _pizza("pizza-2-queijos", "Pizza de 2 Queijos", "Mussarela, catupiry e molho de pizza.", 34.0, 40.0, IMG_PIZZA_QUEIJO, 10),
    _pizza("pizza-chocolate", "Pizza de Chocolate", "Chocolate ou chocolate com queijo.", 37.0, 45.0, IMG_PIZZA_QUEIJO, 11),
    _pizza("pizza-romeu-julieta", "Pizza Romeu e Julieta", "Mussarela e goiabada.", 37.0, 45.0, IMG_PIZZA_CALABRESA, 12),
    # Esfihas
    _esfiha("esfiha-pizza", "Esfiha de Pizza", "Presunto, ketchup, orégano, milho e mussarela.", 9.0, IMG_ESFIHA, 1),
    _esfiha("esfiha-queijo", "Esfiha de Queijo", "Mussarela.", 8.0, IMG_ESFIHA_COMBO, 2),
    _esfiha("esfiha-2-queijos", "Esfiha de 2 Queijos", "Mussarela e catupiry.", 9.0, IMG_ESFIHA, 3),
    _esfiha("esfiha-3-queijos", "Esfiha de 3 Queijos", "Mussarela, catupiry e cheddar.", 9.0, IMG_ESFIHA_COMBO, 4),
    _esfiha("esfiha-carne-moida", "Esfiha de Carne Moída", "Carne moída e queijo.", 9.0, IMG_ESFIHA, 5),
    _esfiha("esfiha-atum", "Esfiha de Atum", "Atum, cebola e mussarela.", 10.0, IMG_ESFIHA_COMBO, 6),
    _esfiha("esfiha-baiana", "Esfiha Baiana", "Calabresa e cebola.", 8.0, IMG_ESFIHA, 7),
    _esfiha("esfiha-calabresa", "Esfiha de Calabresa", "Calabresa com mussarela ou catupiry.", 8.0, IMG_ESFIHA_COMBO, 8),
    _esfiha("esfiha-carne-de-sol", "Esfiha de Carne de Sol", "Carne de sol e mussarela.", 10.0, IMG_ESFIHA, 9),
    _esfiha("esfiha-romeu-julieta", "Esfiha Romeu e Julieta", "Mussarela e goiabada.", 9.0, IMG_ESFIHA_COMBO, 10),
    _esfiha("esfiha-chocolate", "Esfiha de Chocolate", "Chocolate ou chocolate com mussarela.", 9.0, IMG_ESFIHA, 11),
    _esfiha("esfiha-frango", "Esfiha de Frango", "Frango com mussarela ou catupiry.", 8.0, IMG_ESFIHA_COMBO, 12),
    _esfiha("esfiha-mista", "Esfiha Mista", "Mussarela e presunto.", 8.0, IMG_ESFIHA, 13),
    _esfiha("esfiha-portuguesa", "Esfiha Portuguesa", "Presunto, ovo, cebola, ervilha, milho verde e mussarela.", 9.0, IMG_ESFIHA_COMBO, 14),
    # Calzones
    _calzone("calzone-moda", "Calzone Moda da Casa", "Frango, presunto, mussarela, tomate, cebola, catupiry, calabresa, orégano e maionese.", 15.0, 1),
    _calzone("calzone-carne-de-sol", "Calzone de Carne de Sol", "Carne de sol e mussarela.", 15.0, 2),
    _calzone("calzone-carne-moida", "Calzone de Carne Moída", "Carne moída e mussarela.", 15.0, 3),
    _calzone("calzone-calabresa", "Calzone de Calabresa", "Calabresa com mussarela ou catupiry.", 12.0, 4),
    _calzone("calzone-frango", "Calzone de Frango", "Frango com mussarela ou catupiry.", 12.0, 5),
    _calzone("calzone-mussarela", "Calzone de Mussarela", "Mussarela.", 12.0, 6),
    _calzone("calzone-portuguesa", "Calzone Português", "Presunto, ovo, cebola, ervilha, milho verde e mussarela.", 12.0, 7),
    _calzone("calzone-pizza", "Calzone de Pizza", "Presunto, ketchup, orégano, milho e mussarela.", 12.0, 8),
    _calzone("calzone-2-queijos", "Calzone de 2 Queijos", "Mussarela e catupiry.", 12.0, 9),
    _calzone("calzone-3-queijos", "Calzone de 3 Queijos", "Mussarela, catupiry e cheddar.", 12.0, 10),
    _calzone("calzone-chocolate", "Calzone de Chocolate", "Chocolate ou chocolate com mussarela.", 12.0, 11),
    _calzone("calzone-romeu-julieta", "Calzone Romeu e Julieta", "Goiabada e mussarela.", 12.0, 12),
    # Sucos
    _suco("suco-goiaba", "Suco de Goiaba", 6.0, 1),
    _suco("suco-graviola", "Suco de Graviola", 6.0, 2),
    _suco("suco-abacaxi", "Suco de Abacaxi", 6.0, 3),
    _suco("suco-caju", "Suco de Caju", 6.0, 4),
    _suco("suco-acerola", "Suco de Acerola", 6.0, 5),
    _suco("suco-caja", "Suco de Cajá", 6.0, 6),
    _suco("suco-maracuja", "Suco de Maracujá", 8.0, 7),
    _suco("suco-manga", "Suco de Manga", 6.0, 8),
    # Bebidas
    _bebida("h2o", "H2O!", "Gelada.", 7.0, 1),
    _bebida("agua-500ml", "Água 500ml", "Gelada.", 3.0, 2),
    _bebida("agua-com-gas", "Água com Gás 500ml", "Gelada.", 4.5, 3),
    _bebida("refri-lata", "Refrigerante Lata", "Coca, Guaraná ou Pepsi — gelada.", 6.0, 4),
    _bebida("coca-2l", "Coca-Cola 2L", "Garrafa 2 litros.", 15.0, 5),
    _bebida("cajuina-2l", "Cajuína 2L", "Garrafa 2 litros.", 15.0, 6),
    _bebida("coca-retornavel", "Coca-Cola Retornável", "Garrafa 600ml.", 10.0, 7),
    _bebida("guarana-2l", "Guaraná", "Gelado.", 10.0, 8),
    _bebida("pepsi-2l", "Pepsi", "Gelada.", 10.0, 9),
    # Diversos
    {
        "id": "batata-frita", "category_id": "diversos", "name": "Batata Frita",
        "description": "Porção crocante para compartilhar.", "image": None,
        "sizes": _single("batata-frita", 15.0), "available": True, "sort_order": 1,
    },
]

ADDONS = [
    {"id": "pizzas-catupiry", "category_id": "pizzas", "name": "Catupiry", "available": True},
    {"id": "pizzas-cheddar", "category_id": "pizzas", "name": "Cheddar", "available": True},
    {"id": "pizzas-mussarela-extra", "category_id": "pizzas", "name": "Mussarela Extra", "available": True},
    {"id": "pizzas-bacon", "category_id": "pizzas", "name": "Bacon em Cubos", "available": True},
    {"id": "pasteis-catupiry", "category_id": "pasteis", "name": "Catupiry", "available": True},
    {"id": "pasteis-mussarela-extra", "category_id": "pasteis", "name": "Mussarela Extra", "available": True},
    {"id": "pasteis-ovo", "category_id": "pasteis", "name": "Ovo", "available": True},
    {"id": "pasteis-bacon", "category_id": "pasteis", "name": "Bacon Crocante", "available": True},
    {"id": "gigantes-catupiry", "category_id": "pasteis-gigantes", "name": "Catupiry", "available": True},
    {"id": "gigantes-mussarela-extra", "category_id": "pasteis-gigantes", "name": "Mussarela Extra", "available": True},
    {"id": "gigantes-bacon", "category_id": "pasteis-gigantes", "name": "Bacon Crocante", "available": True},
    {"id": "esfihas-catupiry", "category_id": "esfihas", "name": "Catupiry", "available": True},
    {"id": "esfihas-mussarela-extra", "category_id": "esfihas", "name": "Mussarela Extra", "available": True},
]

# Cardápio de exemplo anterior — removido na sincronização.
LEGACY_CATEGORIES = ["doces"]
LEGACY_PRODUCTS = [
    "pizza-frango-catupiry", "pastel-carne-queijo", "pastel-frango-catupiry", "pastel-camarao",
    "esfiha-carne", "esfiha-frango", "esfiha-queijo", "esfiha-carne-queijo",
    "coca-lata", "guarana-lata", "suco-laranja", "pastel-banana", "pastel-chocolate",
]
LEGACY_ADDONS = [
    "borda-catupiry", "borda-cheddar", "mussarela-extra", "bacon-cubos", "catupiry", "bacon",
    "ovo", "queijo-extra", "azeitona", "queijo-gratinado", "catupiry-esfiha",
]


async def main() -> None:
    for c in CATEGORIES:
        await db.categories.update_one({"id": c["id"]}, {"$set": c}, upsert=True)
    for p in PRODUCTS:
        await db.products.update_one({"id": p["id"]}, {"$set": p}, upsert=True)
    for a in ADDONS:
        await db.addons.update_one({"id": a["id"]}, {"$set": a}, upsert=True)
    for cid in LEGACY_CATEGORIES:
        await db.categories.delete_one({"id": cid})
    for pid in LEGACY_PRODUCTS:
        await db.products.delete_one({"id": pid})
    for aid in LEGACY_ADDONS:
        await db.addons.delete_one({"id": aid})
    await db.settings.update_one(
        {"id": "store"},
        {"$set": {"whatsapp": os.environ.get("STORE_WHATSAPP", "558893374812")}, "$setOnInsert": {"open": True, "offline_contingency": False}},
        upsert=True,
    )
    await db.fiscal_certificates.update_one(
        {"id": "default-a1"},
        {
            "$setOnInsert": {
                "id": "default-a1",
                "cnpj": "12345678000199",
                "razao_social": "PASTELARIA CANTO DE CASA LTDA",
                "inscricao_estadual": "061234567",
                "uf": "CE",
                "regime_tributario": "Simples Nacional",
                "ambiente": "homologacao",
                "csc_id": "000001",
                "csc_token_masked": "****-****-****-8F2A",
                "serial_number": "4A91B2C3D4E5F601",
                "subject_cn": "PASTELARIA CANTO DE CASA LTDA:12345678000199",
                "valid_from": "2026-01-15",
                "valid_until": "2027-01-15",
                "active": True,
            }
        },
        upsert=True,
    )
    await ensure_indexes()
    print(f"Seed ok — {await db.products.count_documents({})} produtos, "
          f"{await db.categories.count_documents({})} categorias, {await db.addons.count_documents({})} adicionais.")


if __name__ == "__main__":
    asyncio.run(main())
