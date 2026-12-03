# Ordem de implementação (agente de execução)

Não pular etapas. Contratos: `specs/`. Atualizar `CHANGELOG.md` + `context.md` ao fechar cada bloco.

## 0. Specs (Gate 0) — feito

- [x] `specs/00`–`05` + `MAP.md` + `TODO.md`  
- [ ] Aceite/ajuste pontual do Kayque  

## 1. Skeleton Node no container — feito

Ref: `specs/00-mvp.md`

- [x] `package.json` (type module, scripts)
- [x] `tsconfig.json`
- [x] `src/index.ts` sobe MCP stdio + tool `ping`
- [x] `Dockerfile` multi-stage build → `node dist/index.js`
- [x] `docker compose --profile full build mcp` ok

## 2. Policy + mask — feito

Ref: `specs/02-mask-engine.md`

- [x] `src/policy.ts` lê YAML
- [x] `src/mask.ts` partial / redaction / hash + heurística runtime
- [x] Testes unitários (11) — CPF, email, phone, name, hash, null, yaml>heuristic

## 3. DB + fixtures Acme — feito

Ref: `specs/03-query-safety.md` (interface DbClient)

- [x] `src/db` com interface + `pg` + `DATABASE_URL` + timeout
- [x] Allowlist `public_all` | `yaml`
- [x] Fixtures Acme validadas (`customers`, `orders` + integration test)

## 4. Tools — feito

Ref: `specs/01-tools.md` + `03` + `04`

- [x] `list_tables`
- [x] `describe_schema`
- [x] `classify_pii`
- [x] `sample_safe`
- [x] `query_masked` (estruturado + joins; sem SQL texto)
- [x] Audit stderr
- [x] Smoke Acme (`scripts/smoke-sample.mts`) — PII mascarado

## 5. DX Cursor — feito

Ref: `specs/05-acceptance.md` (DX) · D19

- [x] `.cursor/mcp.json.example` (Compose + host)
- [x] `docs/RUNBOOK.md` Compose + host + Inspector + smoke
- [x] README “5 minutos”

## 6. Higiene — parcial

- [x] `.gitignore` reforçado (`.env`, `mcp.json` local, csv/dumps)
- [x] Checklist `specs/05-acceptance.md` atualizado (falta validação Cursor)
- [ ] OK do Kayque antes de push público
