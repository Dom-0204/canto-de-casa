# Fluxo de Checkout e Emissão de NFC-e (Canto de Casa)

```mermaid
flowchart TD
    A["1. Pedido no Site / Balcão"] --> B["2. Segregação de Receitas no Backend<br/>Lanches: CFOP 5101 | Bebidas ST: CFOP 5405"]
    B --> C["3. Pagamento<br/>Pix (QR Code) / Dinheiro / Cartão"]
    C --> D{"4. Internet / SEFAZ<br/>está online?"}
    D -- "Sim (tpEmis = 1)" --> E["Envia JSON para API Fiscal<br/>(Focus NFe / Nuvem Fiscal)"]
    E --> F["SEFAZ-CE Autoriza<br/>Gera Protocolo + Chave 44 dígitos"]
    D -- "Não - Queda sexta à noite (tpEmis = 9)" --> G["Modo Contingência Offline<br/>Venda NÃO trava: gera chave local + fila de sincronização"]
    F --> H["5. Armazena XML por 5 anos<br/>(coleção fiscal_documents)"]
    G --> H
    H --> I["6. Impressão / Tela do Cliente<br/>Exibe DANFE NFC-e + QR Code"]
    G -. "Quando internet volta" .-> J["Botão Sincronizar Contingência<br/>Envia lote pendente para SEFAZ"]
```

## Resumo do Fluxo no Código
1. **Pedido (`POST /api/orders`)**: O cliente monta o carrinho e escolhe pagamento (Pix, Dinheiro ou Cartão).
2. **Segregação Automática (`backend/lib/fiscal.py`)**: A função `classify_category()` verifica cada item. Lanches preparados na hora (`pasteis`, `pizzas`, `esfihas`, `calzones`, `sucos`) recebem **CFOP 5101 / CSOSN 102**; bebidas industrializadas (`bebidas`) recebem **CFOP 5405 / CSOSN 500 (Substituição Tributária)**.
3. **Contingência Offline (`tpEmis = 9`)**: Se a flag `offline_contingency` estiver ativa (simulando queda de internet na sexta-feira à noite), o sistema não bloqueia a venda — emite a NFC-e localmente em contingência (`status = "contingencia_offline"`) e guarda na fila.
4. **QR Code e Guarda do XML**: O sistema gera o QR Code (`GET /api/orders/{id}/nfce-qr.svg`), exibe no rastreio do pedido (`/pedido/{id}`) e salva o XML completo com prazo de retenção legal de **5 anos** (`xml_retention_until`).
