# Mapa mental — lgpd-mask-mcp

```text
                    ┌─────────────────────────────────────┐
                    │  Cursor / outros agents (MCP client) │
                    └─────────────────┬───────────────────┘
                                      │ stdio (JSON-RPC)
                                      ▼
┌─────────────────────────────────────────────────────────────────┐
│  MCP Server (Node 20 / TypeScript)                              │
│  tools: list_tables · describe_schema · classify_pii            │
│         sample_safe · query_masked (estruturado, sem SQL texto) │
│                                                                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────────────┐ │
│  │ policy   │→ │ mask     │  │ query    │  │ audit (stderr)  │ │
│  │ YAML     │  │ engine   │  │ builder  │  │ sem PII         │ │
│  └──────────┘  └──────────┘  └────┬─────┘  └─────────────────┘ │
│         ▲                         │ SELECT gerado pelo server   │
│         │ heurística se coluna    ▼                             │
│         │ fora do YAML      ┌──────────┐                        │
│         └───────────────────│ db port  │ ← interface (MySQL F2) │
└─────────────────────────────┴────┬─────┴────────────────────────┘
                                   │ pg (MVP)
                                   ▼
                         ┌──────────────────┐
                         │ Postgres 16      │
                         │ fixtures Acme    │
                         │ (dados sintéticos)│
                         └──────────────────┘
```

## Fluxo feliz (aceite)

```text
list_tables → describe_schema(customers) → sample_safe(customers, limit=5)
→ linhas com full_name/email/cpf/phone/notes mascarados; id/created_at ok
```

## Precedência PII (por coluna)

```text
1. Regra YAML da tabela.coluna  → strategy da policy
2. Senão, match heuristics      → strategy do pattern
3. Senão                        → valor cru (não-PII)
NULL sempre permanece null
```

## Camadas de segurança

```text
sem SQL do agent → builder interno → allowlist tabelas
→ só SELECT → LIMIT ≤ 50 → timeout 5s → mask em toda coluna PII → audit
```
