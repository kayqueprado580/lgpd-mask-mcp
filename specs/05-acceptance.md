# Spec 05 — Aceite MVP

Checklist. Marcar ao validar.

## Infra

- [x] `docker compose up -d db` → `\dt` mostra `customers`, `orders`  
- [x] Seed só sintético (nenhum dado real)  
- [x] `docker compose --profile full build mcp` OK (stdio via `compose run`)  

## Mask (unit)

- [x] Testes da spec 02 passando (`npm test` — mask + builder + db)  

## Tools (manual ou Inspector)

- [x] Smoke path `sample_safe` via `scripts/smoke-sample.mts` — sem CPF/email crus  
- [ ] `list_tables` via Cursor/Inspector  
- [ ] `describe_schema` `customers` via Cursor/Inspector  
- [ ] `classify_pii` via Cursor/Inspector  
- [ ] `sample_safe` via Cursor  
- [ ] `query_masked` com join `customers`↔`orders`  
- [ ] `query_masked` com tabela fora allowlist (modo yaml) → erro  
- [ ] Pedido com identificador ilegal → erro (não executa)  

## DX

- [x] RUNBOOK: Compose stdio + host Node; default Compose  
- [x] `.cursor/mcp.json.example` utilizável  
- [x] README “5 minutos” + texto **reduz risco**  

## Guardrails smoke

- [x] Nenhum `console.log` no `src/` (só stderr)  
- [x] `.env` no `.gitignore`; `MASK_SALT` só no example  
- [x] Audit stderr em JSON sem PII (código)  

## Sucesso D15

- [ ] Do Cursor: `sample_safe` em `customers` sem PII cru  

**MVP local quase completo; D15 fecha quando Kayque validar no Cursor.**
