# Spec 04 — Auditoria

## Destino

**stderr** apenas (D10). Nunca stdout (stdio MCP).

## Evento mínimo (por tool que toca DB)

| Campo | Exemplo | Nota |
|-------|---------|------|
| `ts` | ISO-8601 | |
| `tool` | `sample_safe` | |
| `tables` | `["customers"]` | sem dados |
| `row_count` | `5` | |
| `duration_ms` | `12` | |
| `ok` | `true`/`false` | |
| `error_code` | `ALLOWLIST` | opcional, sem detalhe sensível |

Formato: uma linha JSON por evento (fácil de grepar).

## Proibido no log

- Valores de colunas  
- Conteúdo de `where.value` se a coluna for PII (MVP simples: **não logar where values**; só `where_count`)  
- `DATABASE_URL`, senhas, `MASK_SALT`  
- Rows mascaradas ou cruas

## Tools sem DB

`classify_pii` (só policy): audit opcional com `row_count: 0`.
