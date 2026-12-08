# DER — Modelagem do Banco de Dados (MongoDB) Atualizada para NFC-e

O sistema utiliza **MongoDB** com coleções estruturadas. Para atender às exigências fiscais (Certificado A1, Chaves de Acesso, Contingência Offline e guarda de XML por 5 anos), foram adicionadas as coleções `fiscal_certificates` e `fiscal_documents`, além de campos fiscais nos itens do pedido (`orders.items`) e nas configurações (`settings`).

```mermaid
erDiagram
    CATEGORIES {
        string id PK
        string name
        float addon_price
        int sort_order
    }
    PRODUCTS {
        string id PK
        string category_id FK
        string name
        float price
        boolean available
    }
    SETTINGS {
        string id PK
        boolean open
        string whatsapp
        boolean offline_contingency "NOVO: Simula queda de internet"
        datetime updated_at
    }
    FISCAL_CERTIFICATES {
        string id PK
        string cnpj "NOVO: CNPJ do emitente"
        string razao_social
        string inscricao_estadual
        string uf
        string ambiente "homologacao | producao"
        string csc_id "Codigo de Seguranca Contribuinte"
        string serial_number "Numero de serie do Certificado A1"
        string valid_until
        boolean active
    }
    ORDERS {
        string id PK
        string code
        string status
        string customer_name
        string customer_phone
        string payment_method
        float subtotal
        float discount
        float total
        object fiscal_summary "NOVO: resumo NFC-e e totais 5101/5405"
        datetime created_at
    }
    ORDER_ITEMS {
        string product_id FK
        string product_name
        string category_id
        float unit_price
        int quantity
        string fiscal_type "NOVO: producao_propria | revenda_st"
        string cfop "NOVO: 5101 ou 5405"
        string ncm "NOVO: NCM do item"
        string csosn "NOVO: 102 ou 500"
    }
    FISCAL_DOCUMENTS {
        string id PK
        string order_id FK
        string order_code
        string modelo "65 (NFC-e)"
        int serie
        int numero
        string chave_acesso "NOVO: 44 digitos unicos"
        int tp_emis "1=Normal | 9=Contingencia Offline"
        string status "autorizada | contingencia_offline"
        string protocolo
        string qr_code_url
        float total_producao_propria "CFOP 5101"
        float total_revenda_st "CFOP 5405"
        json api_request_json "Payload Focus NFe / Nuvem Fiscal"
        text xml_content "NOVO: XML completo da NFC-e"
        datetime xml_retention_until "NOVO: created_at + 5 anos"
        datetime synced_at
        datetime created_at
    }

    CATEGORIES ||--o{ PRODUCTS : "contem"
    ORDERS ||--|{ ORDER_ITEMS : "possui"
    ORDERS ||--|| FISCAL_DOCUMENTS : "gera NFC-e"
    FISCAL_CERTIFICATES ||--o{ FISCAL_DOCUMENTS : "assina"
```

## O que mudou no Banco de Dados (Resumo para a Apresentação)
1. **`fiscal_certificates` (Nova coleção):** guarda os dados do **Certificado Digital A1** (CNPJ, Inscrição Estadual, número de série, validade e CSC para gerar o QR Code).
2. **`fiscal_documents` (Nova coleção):** guarda cada **NFC-e (Modelo 65)** com **chave de acesso de 44 dígitos**, `tp_emis` (`1` normal ou `9` contingência offline), protocolo, JSON enviado à API e o **XML completo com retenção obrigatória de 5 anos** (`xml_retention_until`).
3. **`orders` e `order_items` (Alteradas):** cada item agora grava `cfop` (`5101` ou `5405`), `ncm`, `csosn` e `fiscal_type`, e o pedido guarda o `fiscal_summary` para exibir o QR Code na tela do cliente.
4. **`settings` (Alterada):** ganhou o campo `offline_contingency` para ativar/testar o modo sem internet.
