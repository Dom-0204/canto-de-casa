# Pastelaria Canto de Casa — Sistema de Pedido Online

## O que o app faz
Web app mobile-first de pedidos para pizzaria/esfiheria/pastelaria: cardápio real (do
ementa.pdf, 8 categorias / ~68 itens), carrinho persistente (localStorage), checkout com
Retirada/Entrega grátis, pagamento (Pix copia-e-cola + QR gerado no servidor, Dinheiro
com troco, Cartão), cupons de desconto, rastreio em tempo real /pedido/{id} + WhatsApp,
"Pedir novamente", e painel /admin com: Visão geral (dashboard), Cozinha (KDS 4 colunas
com alerta sonoro), Pedidos, Cardápio (CRUD completo de produtos/categorias/adicionais
com upload de fotos), Loja (abrir/fechar + WhatsApp) e Clientes (por telefone).

## Rodando
- Backend FastAPI :8001 (supervisor "backend"), frontend Vite :3000 ("frontend"), mongod local.
- Seed: `cd /app/backend && python seed.py` (idempotente; restaura cardápio original e
  sincroniza whatsapp do env; remove itens legados do cardápio de exemplo).

## Auth (papéis)
- **Sem login de cliente** — pedidos anônimos, rastreio por URL /pedido/{id}.
- **Equipe:** `dono` (`ADMIN_PASSWORD`, default `cantodecasa123`), `gerente`
  (`MANAGER_PASSWORD`, default `gerente123`) e `funcionario` (`STAFF_PASSWORD`,
  default `cozinha123`). `/api/auth/login` aceita o perfil e a senha e seta o cookie
  httpOnly `canto_admin` (JWT HS256, 7 dias); `/api/auth/me` retorna perfil e permissões.
- Permissões: dono (dashboard, cozinha, pedidos, cardápio, loja, clientes e fiscal);
  gerente (cozinha, pedidos, cardápio, loja e clientes); funcionário (cozinha e pedidos).
  Configure senhas próprias no ambiente de produção.

## Modelo de dados (Mongo, db "app"; ids uuid4 string)
- `categories`: {id, name, addon_price, sort_order} — preço do adicional é REGRA DA
  CATEGORIA (pizzas R$4,00; pastéis/gigantes/esfihas R$2,00 — confirma no "ACRÉSCIMOS" do PDF).
- `products`: {id, category_id, name, description, image (URL externa ou /api/images/{id}),
  sizes:[{id,name,price}], available, sort_order} — pizzas M/G; demais "Único".
- `addons`: {id, category_id, name, available} — preço herdado da categoria.
- `orders`: {id, code 4 chars, status (pendente|em_preparo|saiu_para_entrega|entregue|
  cancelado), fulfillment (entrega|retirada), address|null, payment_method (pix|dinheiro|
  cartao_credito|cartao_debito), change_for, items[{...}], subtotal, delivery_fee(0),
  discount, coupon_code, total, pix_payload (BR Code EMV+CRC16 quando pix), created_at,
  updated_at}. **Preço/desconto recalculados no servidor a partir dos ids.**
- `coupons`: {id, code (único, uppercase), type (percentual|fixo), value, min_order,
  description, active, created_at}. Desconto: percentual sobre subtotal; fixo limitado ao
  subtotal; exige min_order; total nunca negativo.
- `settings`: {id:"store", open, whatsapp, updated_at}.
- `images`: {id, data (bytes), content_type} — fotos de produto enviadas no painel.

## Endpoints (todos no api_router, prefixo /api)
- `GET /menu` — catálogo completo + store_open + whatsapp
- `POST /orders` — 201; 409 loja fechada; 400 troco<total / cupom inválido / abaixo do
  mínimo; 422 entrega sem endereço. Aceita `coupon_code`.
- `GET /orders?ids=` · `GET /orders/{id}` · `GET /orders/{id}/pix.svg`
- `POST /coupons/validate` {code, subtotal} → desconto (público) · `GET /coupons/active`
  (selo público na home)
- `POST /images` (multipart, dono/gerente) · `GET /images/{id}` (público, cache imutável)
- `POST /auth/login` · `POST /auth/logout` · `GET /auth/me`
- Admin: pedidos e atualização de status para os três perfis; dashboard e NFC-e só para
  dono; configurações (PUT), clientes, cardápio e cupons para dono/gerente. Leitura de
  configurações fica disponível para todos os perfis autenticados.
- Menu (dono/gerente): `GET /admin/menu`, CRUD de produtos, categorias e adicionais.
- Cupons (dono/gerente): `GET|POST|PATCH|DELETE /admin/coupons/{id}`.
- Fiscal (dono): `/admin/fiscal/*`.

## Fluxos-chave
- Cliente: `/` (busca + chips de categoria + **selo de cupons ativos — toque copia o código**) → sheet (tamanho, adicionais, obs, qtd) →
  `/carrinho` (cupom aplicável) → `/checkout` → `/pedido/{id}` (poll 10s, Pix QR +
  copia-e-cola + aviso de confirmação pela loja, botão "Pedir novamente", WhatsApp).
  `/pedidos` lista histórico (localStorage) com "Pedir novamente" por pedido.
- Admin: `/admin` → perfil e senha → abas conforme as permissões. Visão geral (poll 30s),
  Cozinha/KDS (kanban 4 colunas,
  poll 8s, beep em pedido novo, **pendentes/em preparo com 15+ min ganham borda vermelha
  e "15+ min esperando"**), Pedidos (lista), Cardápio (CRUD + fotos + esgotado),
  Loja, Clientes.

## Fatos de seed / teste
- 8 categorias: Pastéis Gigantes, Pastéis, Pizzas, Esfihas, Calzones, Sucos, Bebidas, Diversos.
- Pizza Calabresa M R$35 / G R$40; Gigante Completo R$13; acréscimos: pizza +R$4, resto R$2.
- WhatsApp real da loja: 558893374812 (env STORE_WHATSAPP, editável na aba Loja).
- **Pix é placeholder** (pix@cantodecasa.com.br): copia-e-cola/QR funcionais para teste,
  NÃO recebem dinheiro até trocar `PIX_KEY` no backend/.env.
- Cupons de teste no banco: BEMVINDO10 (percentual 10%), CUPOMMIN (fixo R$5, mínimo R$100).
- Pedidos de exemplo: vários com código de 4 letras (ver painel Pedidos).
- Senhas padrão da equipe: ver memory/test_credentials.md.
