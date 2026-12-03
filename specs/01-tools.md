# Spec 01 — Tools

Todas as tools: input validado com **Zod**; erros em mensagem clara (sem stack com PII); resposta tipicamente JSON serializado em text content MCP.

Limites globais (D4): `limit` default razoável, **max 50**; query timeout **5s**.

---

## `list_tables`

**Input:** `{}` ou `{ "schema"?: string }` (default `public`).

**Output:**
```json
{ "tables": ["customers", "orders"], "schema": "public", "allowlist_mode": "public_all" | "yaml" }
```

**Regras:** só tabelas permitidas pela allowlist (spec 03).

---

## `describe_schema`

**Input:** `{ "table": string, "schema"?: string }`

**Output:** lista de colunas:
```json
{
  "table": "customers",
  "columns": [
    { "name": "id", "data_type": "integer", "pii": false },
    { "name": "email", "data_type": "text", "pii": true, "pii_type": "email", "strategy": "partial", "source": "yaml" }
  ]
}
```

**Erro:** tabela fora da allowlist.

---

## `classify_pii`

**Input:** `{ "table": string }` ou `{ "table": string, "columns": string[] }`

**Output:** por coluna — `pii`, `pii_type?`, `strategy?`, `source`: `yaml` | `heuristic` | `none`.

Não acessa valores de linha — só nomes/policy/heurística.

---

## `sample_safe`

**Input:** `{ "table": string, "limit"?: number }` (`limit` 1..50, default 10)

**Output:**
```json
{
  "table": "customers",
  "limit": 5,
  "row_count": 5,
  "rows": [ { "id": 1, "full_name": "M***", "email": "m***@...", "...": "..." } ],
  "masked_columns": ["full_name", "email", "cpf", "phone", "notes"]
}
```

Toda coluna PII (yaml ou heuristic) **já mascarada**. NULL permanece `null`.

---

## `query_masked`

**Input (estruturado — sem campo SQL texto):**

```json
{
  "from": "customers",
  "columns": ["customers.id", "customers.email", "orders.amount_cents"],
  "joins": [
    {
      "type": "inner",
      "table": "orders",
      "on": { "left": "customers.id", "right": "orders.customer_id" }
    }
  ],
  "where": [
    { "column": "orders.status", "op": "eq", "value": "pending" }
  ],
  "order_by": [{ "column": "customers.id", "direction": "asc" }],
  "limit": 20
}
```

**Ops `where` MVP:** `eq` | `neq` | `gt` | `gte` | `lt` | `lte` | `like` | `is_null` | `is_not_null`  
**Joins MVP:** `inner` | `left`  
**Identificadores:** apenas `table.column` ou `column` se `from` único e sem ambiguidade.

**Output:** igual espírito de `sample_safe` (`rows`, `row_count`, `masked_columns`, eco do pedido sem valores sensíveis de where se forem PII — where values podem ser logados só como “presente”, ver audit).

**Erros:** tabela/coluna fora allowlist; join/on inválido; limit > 50; identificador ilegal.

---

## Fora desta spec

- Tool de escrita  
- Tool que aceite `sql: "SELECT ..."`  
- Streaming de rows
