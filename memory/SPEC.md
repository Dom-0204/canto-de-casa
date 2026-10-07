# Pastelaria Canto de Casa — Sistema de Pedido Online

## O que o app faz
Web app mobile-first de pedidos para pizzaria/esfiheria/pastelaria tradicional:
cardápio de carregamento instantâneo (1 endpoint), carrinho persistente
(localStorage), checkout com Retirada na Loja / Entrega grátis, pagamento
(Pix copia-e-cola + QR gerado no servidor, Dinheiro com troco, Cartão
crédito/débito na maquininha), rastreio do pedido em tempo real em
/pedido/{id} + botão de WhatsApp, e painel administrativo (/admin) com alerta
sonoro para pedidos novos, transição de status, abrir/fechar loja e edição de
preços/esgotados.

## Rodando
- Backend FastAPI :8001 (supervisor "backend"), frontend Vite :3000 ("frontend"),
  mongod local. Seed: `cd /app/backend && python seed.py` (idempotente).
- Config em backend/.env: ADMIN_PASSWORD, ADMIN_SECRET, PIX_KEY, PIX_MERCHANT,
  PIX_CITY, STORE_WHATSAPP, MONGO_URL, DB_NAME, CORS_ORIGINS.

## Auth (papéis)
- **Sem login de cliente** — pedidos são anônimos, rastreio por URL /pedido/{id}.
- **Admin: senha única** (env `ADMIN_PASSWORD`, default `cantodecasa123`) →
  `POST /api/auth/login` seta cookie httpOnly `canto_admin` (JWT HS256, 7 dias).
  Rotas /api/admin/* dependem de `require_admin`. Logout via endSession() (hard redirect).

## Modelo de dados (Mongo, db "app"; ids são uuid4 string)
- `categories`: {id, name, addon_price, sort_order} — preço do adicional é REGRA DA
  CATEGORIA (pizzas R$4,00; pastéis/esfihas R$2,00).
- `products`: {id, category_id, name, description, image, sizes:[{id,name,price}],
  available, sort_order} — tamanhos alteram o preço base (pizza-calabresa: M R$35 / G R$40).
- `addons`: {id, category_id, name, available} — preço herdado da categoria.
- `orders`: {id, code (4 chars p/ humano), status (pendente|em_preparo|saiu_para_entrega|
  entregue|cancelado), fulfillment (entrega|retirada), address|null, payment_method
  (pix|dinheiro|cartao_credito|cartao_debito), change_for, items[{product_id,
  product_name, size_id, size_name, addons[{id,name,price}], unit_price, quantity,
  notes}], subtotal, delivery_fee (0 — entrega grátis), total, pix_payload (BR Code
  EMV + CRC16, gerado no servidor quando pix), created_at, updated_at}.
  **Preço é recalculado no servidor a partir dos ids** — cliente envia só ids.
- `settings`: {id:"store", open, whatsapp}.

## Endpoints (todos no api_router, prefixo /api)
- `GET /menu` — catálogo completo + store_open + whatsapp (1 request, staleTime 60s)
- `POST /orders` — 201 cria; **409 loja fechada**; 400 troco<total; 422 entrega sem endereço
- `GET /orders?ids=a,b` (meus pedidos) · `GET /orders/{id}` (rastreio público) ·
  `GET /orders/{id}/pix.svg` (QR Code SVG)
- `POST /auth/login` · `POST /auth/logout` · `GET /auth/me`
- Admin (cookie): `GET /admin/orders`, `PATCH /admin/orders/{id}/status`,
  `GET|PUT /admin/settings`, `GET /admin/menu`, `PATCH /admin/products/{id}`
  ({available?, sizes?}), `PATCH /admin/addons/{id}`, `PATCH /admin/categories/{id}`

## Fluxos-chave
- Cliente: `/` → sheet do produto (tamanho, adicionais com preço da categoria,
  observações, quantidade) → sacola `/carrinho` (localStorage
  `canto-de-casa-cart-v1`, sobrevive a reload; avisa item indisponível) →
  `/checkout` (dados, retirada/entrega + endereço, pagamento, resumo) →
  `/pedido/{id}` (poll 10s, timeline 4 passos, QR Pix + copia-e-cola, botão
  WhatsApp com resumo do pedido). "Meus pedidos" `/pedidos` lista os ids do
  localStorage.
- Admin: `/admin` → login por senha → abas **Pedidos** (kanban 4 colunas, poll 8s,
  beep Web Audio + toast em pedido novo, botões Aceitar/Saiu p/ entrega/Entregue/
  Cancelar), **Cardápio** (editar preço por tamanho, esgotar produto/adicional,
  preço do adicional da categoria), **Loja** (abrir/fechar + WhatsApp).

## Fatos de seed / teste
- 5 categorias, 19 produtos, 11 adicionais. Loja inicia ABERTA.
- WhatsApp da loja: 5511999999999 (placeholder — editar em /admin → Loja).
- PIX_KEY pix@cantodecasa.com.br (placeholder — trocar no backend/.env pelo Pix real).
- Pedidos de exemplo criados nos testes: #5RCV (em_preparo), #827C, #RWXQ,
  #6QHX (em_preparo). Ver memory/test_credentials.md para a senha.
