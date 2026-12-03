# `src/`

| File | Role |
|------|------|
| `index.ts` | MCP stdio entry (+ `ping`) |
| `policy.ts` | Load/validate YAML; resolve coluna |
| `mask.ts` | partial / redaction / hash |
| `mask.test.ts` | Testes do motor (spec 02) |
| `db/` | `DbClient` + Postgres + allowlist |
| `query/` | Builder SELECT estruturado |
| `audit.ts` | Log JSON stderr sem PII |
| `tools/register.ts` | 5 tools MVP + ping no index |

Ordem: `docs/IMPLEMENTATION-ORDER.md` · contratos: `specs/`.
