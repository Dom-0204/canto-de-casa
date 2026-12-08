# Roteiro da Apresentação — Equipe 1: Canto de Casa (8 minutos)

> **Dica para apresentar:** Cada bloco dura cerca de **2 minutos**. Se estiver apresentando em dupla ou trio, cada pessoa pode ficar com 1 ou 2 blocos.

---

## Bloco 1: Arquitetura Fiscal (2 min)
**O que mostrar:** Visão geral do site (Cardápio -> Checkout -> Pedido) e explicar por que usamos NFC-e.

**Fala sugerida:**
> "Nosso sistema é a plataforma de pedidos da **Pastelaria Canto de Casa**, que atende venda rápida no balcão, retirada e delivery próprio.
> Como vendemos direto para o **consumidor final (pessoa física)**, o documento fiscal correto da nossa arquitetura é a **NFC-e (Nota Fiscal de Consumidor Eletrônica — Modelo 65)**, que substitui o antigo cupom fiscal e gera o QR Code na hora.
> Não usamos **NF-e (Modelo 55)** aqui porque ela é voltada para venda B2B entre empresas ou transporte interestadual de carga, nem **NFS-e**, porque lanchonete vende mercadoria/alimento, não prestação de serviço."

---

## Bloco 2: Regra de Negócio no Código — O "Pulo do Gato" (2 min)
**O que mostrar:** O código em `backend/lib/fiscal.py` (`classify_category`) e a aba **Fiscal (NFC-e)** no `/admin` com o simulador de **Contingência Offline**.

**Fala sugerida:**
> "Em uma lanchonete, temos dois tipos de produto com tributação diferente — esse é o nosso **pulo do gato** no código:
> 1. **Produção Própria (CFOP 5101 / CSOSN 102):** pastéis, pizzas, esfihas, calzones e sucos feitos na hora.
> 2. **Revenda com Substituição Tributária (CFOP 5405 / CSOSN 500):** refrigerantes em lata, garrafas e água, onde o imposto já foi recolhido antes pela fábrica/distribuidora. Se não separarmos no código, a lanchonete paga imposto duplicado sobre a bebida.
>
> O segundo desafio é a **Contingência Offline (`tpEmis = 9`)**: se a internet da lanchonete cair numa sexta-feira à noite, o sistema não pode parar de vender. No painel admin, conseguimos simular a queda de internet: o pedido continua fechando, gera a NFC-e localmente com QR Code de contingência e fica na fila. Quando a internet volta, clicamos em **Sincronizar** para enviar tudo à SEFAZ."

---

## Bloco 3: Integração & Dados / DER (2 min)
**O que mostrar:** O arquivo `docs/combo-nfce-focusnfe.json` (ou o botão **"Visualizar JSON do Combo"** no `/admin`) e o diagrama **DER** (`docs/DER-banco-de-dados.md`).

**Fala sugerida:**
> "Na integração com APIs fiscais como **Focus NFe, Nuvem Fiscal ou PlugNotas**, nosso backend monta um JSON único por pedido, mas já com os itens separados por CFOP: por exemplo, no combo **1 Pastel Moda da Casa (`CFOP 5101`) + 1 Refrigerante Lata (`CFOP 5405`)**.
>
> No banco de dados (MongoDB), atualizamos a modelagem (DER) criando duas coleções principais:
> - **`fiscal_certificates`**: armazena os dados do **Certificado Digital A1** (CNPJ, Inscrição Estadual, número de série, validade e CSC para o QR Code).
> - **`fiscal_documents`**: guarda cada NFC-e emitida com a **chave de acesso de 44 dígitos**, status (`autorizada` ou `contingencia_offline`), o JSON enviado e o **XML completo com prazo de retenção legal de 5 anos** (`xml_retention_until`)."

---

## Bloco 4: Impacto no Modelo de Negócios (2 min)
**O que mostrar:** Slide/resumo dos custos de mensageria fiscal e da Reforma Tributária (CBS/IBS).

**Fala sugerida:**
> "Por fim, analisamos o impacto disso na mensalidade que cobraríamos do dono da lanchonete:
> - **Custo de Mensageria Fiscal:** integrar com APIs como Focus NFe ou Nuvem Fiscal gera um custo recorrente por CNPJ ativo ou por volume de notas emitidas (em média R$ 30 a R$ 80/mês por loja, além do armazenamento dos XMLs por 5 anos). Isso entra direto no custo fixo do nosso SaaS, então a mensalidade precisa cobrir a infraestrutura + a mensageria fiscal sem achatar nossa margem.
> - **Reforma Tributária (CBS e IBS):** a transição para os novos tributos (Contribuição sobre Bens e Serviços e Imposto sobre Bens e Serviços) exige novos campos no XML/JSON das notas — no nosso JSON já deixamos previstos `cbs_aliquota_estimada` e `ibs_aliquota_estimada`. Isso aumenta o valor percebido do nosso sistema: o cliente paga uma mensalidade um pouco maior, mas fica em dia com a SEFAZ sem risco de multa."
