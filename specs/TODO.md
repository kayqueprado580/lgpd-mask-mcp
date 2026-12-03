# TODO completo — o que falta

Legenda: `[ ]` pendente · `[~]` parcial/bootstrap · `[x]` feito

## Gate 0 — Specs (SDD)

- [x] Rodadas de definição A–C + E → `docs/DECISIONS.md` D1–D20  
- [x] `specs/00-mvp.md` … `05-acceptance.md`  
- [x] `specs/MAP.md` + `specs/TODO.md` + `specs/README.md`  
- [ ] Aceite rápido do Kayque nas specs (só leitura / ajustes pontuais)

## Bloco 1 — Skeleton MCP

- [x] `package.json` (type module, scripts build/start/dev)  
- [x] `tsconfig.json`  
- [x] deps: `@modelcontextprotocol/sdk`, `zod` (`pg`/yaml no Bloco 2–3)  
- [x] `src/index.ts` — server stdio + tool `ping`  
- [x] `Dockerfile` multi-stage  
- [x] `docker compose --profile full build mcp` ok  
- [x] Logs só stderr  

## Bloco 2 — Policy + mask

- [x] `src/policy.ts` — load/validate YAML  
- [x] `src/mask.ts` — partial / redaction / hash  
- [x] Heurística runtime se coluna fora do YAML  
- [x] free_text → sempre redaction  
- [x] NULL → null  
- [x] `MASK_SALT` para hash  
- [x] Testes unitários (spec 02) — 11 passing  
- [x] Comentário policy (heurística = runtime)

## Bloco 3 — DB + Acme

- [x] `fixtures/acme/001_schema.sql` + `002_seed.sql`  
- [x] Compose monta seed no init do Postgres  
- [x] `src/db/types.ts` — interface `DbClient`  
- [x] `src/db/postgres.ts` — `pg` + timeout + `DATABASE_URL`  
- [x] `ALLOWLIST_MODE` (`public_all` \| `yaml`)  
- [x] Health: listar tabelas Acme via código + `npm run test:db`  

## Bloco 4 — Tools

- [x] `list_tables`  
- [x] `describe_schema`  
- [x] `classify_pii`  
- [x] `sample_safe`  
- [x] `query_masked` (builder estruturado + joins + where param)  
- [x] Auditoria stderr (spec 04)  
- [x] Rejeitar SQL texto / tabelas fora allowlist  
- [x] Smoke sample Acme sem PII cru  

## Bloco 5 — DX

- [x] `.cursor/mcp.json.example` (Compose + host)  
- [x] `docs/RUNBOOK.md` — Compose stdio + Node host + Inspector  
- [x] README “como usar em 5 minutos”  
- [x] Status README = MVP usável  

## Bloco 6 — Higiene

- [x] `.gitignore` reforçado  
- [x] GUARDRAILS alinhado (heurística runtime)  
- [ ] Pedir OK Kayque para remote/push público  
- [x] Não commitar `.env` / dumps reais (gitignore)  
- [ ] Kayque valida D15 no Cursor  

## Fase 2 (explícito fora do MVP)

- [ ] Adapter MySQL + Compose opcional  
- [ ] Staging scrubbed (dump fora do git)  
- [ ] (Opcional) SQL texto com parser hard — só se D11 mudar  

## Memória (sempre)

- [ ] Atualizar `CHANGELOG.md` + `context.md` ao fechar cada bloco  
