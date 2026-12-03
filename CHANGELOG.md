# Changelog — lgpd-mask-mcp

## 2026-12-03 — Restore packaging + verify stack (branch tech/)

- **O quê:** Branch `tech/restore-packaging-cursor-dx` com `package.json`, `.gitignore`, `.dockerignore`, `.env.example`, rules Cursor e `mcp.json.example` (omitidos no commit inicial); scripts `test`/`test:db` com entrypoints explícitos; stack Compose + build + 17 testes + smoke OK. Ignores reforçados (`.cursor/*` com allowlist de example/rules, `.claude/`, secrets no Docker context).
- **Por quê:** MVP no git sem `package.json`/ignores quebrava clone/build; glob `**/*.test.ts` pulava `mask.test.ts` no Alpine; entrega via PR em vez de push direto em `main`.
- **Antes → Depois:** Artefatos locais só no disco → na branch; 6 testes acidentais → 17 verdes + smoke; commits locais em `main` → `main` alinhada a `origin/main`.
- **Impacto:** Clone/build/test reproduzível após merge do PR; Kayque abre o PR manualmente.

## 2026-12-03 — Harden .gitignore / .dockerignore

- **O quê:** `.gitignore` com allowlist Cursor (só `mcp.json.example` + `rules/`); bloqueio `.env*`, `pii-policy.yaml`, dumps/CSV, `.claude/`. `.dockerignore` alinhado (secrets + docs/specs fora do build context). `docs/UPLOAD.md` atualizado com a mesma lista.
- **Por quê:** Kayque pediu ignores corretos antes do PR.
- **Antes → Depois:** Só `.cursor/mcp.json` ignorado → todo `.cursor/*` local fora, com exceções versionáveis.
- **Impacto:** Menos risco de subir `mcp.json`/`.env` no git ou na imagem; branch pushed e pronta para PR manual.

## 2026-12-03 — Branch tech pronta para PR

- **O quê:** `context`/`CHANGELOG` marcando `tech/restore-packaging-cursor-dx` como PR-ready (packaging + ignores + verificação de stack).
- **Por quê:** Kayque abre o PR manualmente e pediu título/descrição no chat.
- **Antes → Depois:** Trabalho local → branch remota atualizada.
- **Impacto:** Só falta abrir o PR no GitHub.

## 2026-12-02 — Scrub paths absolutos + secrets dos artefatos versionáveis

- **O quê:** Removidos paths `C:/Users/...` de README/`mcp.json.example`; placeholders `<ABSOLUTE_PATH_TO_THIS_REPO>` / `<LOCAL_*>`; `.env.example` sem senha real; Compose exige senha/salt via `.env`; `DATABASE_URL` obrigatória no código; `docs/UPLOAD.md` (upload web não respeita gitignore); limpeza de paths Empregos em AGENTS/rules.
- **Por quê:** Kayque sobe o repo via UI web; path absoluto e `.env` não podem ir.
- **Antes → Depois:** Examples com path/senha da máquina → placeholders + checklist de exclusão.
- **Impacto:** `.env` / `.cursor/mcp.json` locais continuam só na máquina; ao zipar, seguir `docs/UPLOAD.md`.

## 2026-12-02 — README: o quê / como / outro projeto / GitHub

- **O quê:** README reescrito — conceito MCP, 5 minutos, uso em outro projeto Cursor, tabela do que o `.gitignore` bloqueia, tools e alinhamento host vs Compose.
- **Por quê:** Kayque pediu clareza antes de reutilizar/publicar.
- **Antes → Depois:** README curto/ambíguo no default → guia utilizável.
- **Impacto:** Menos atrito para plugar em outro workspace e para primeiro push.

## 2026-12-02 — Demo visual E2E (build + plug + tools)

- **O quê:** Build Compose/TS; `.cursor/mcp.json` (host); `scripts/demo-visual.mts` chamou tools via stdio MCP; HTML `docs/demo/index.html`; canvas de resultados.
- **Por quê:** Kayque pediu build, plug e teste de forma visual.
- **Antes → Depois:** MVP documentado → prova executada com DEMO OK (sample_safe mascarado).
- **Impacto:** D15 validado via client MCP; falta só confirmação no painel MCP do Cursor.

## 2026-12-02 — Bloco 6 parcial: higiene

- **O quê:** `.gitignore` reforçado; checklist de aceite atualizado (itens locais marcados; D15 Cursor pendente). Sem push remoto.
- **Por quê:** Fechar higiene do MVP; remoto só com OK do Kayque.
- **Antes → Depois:** DX pronto → repo pronto para uso local + validação humana no Cursor.
- **Impacto:** Próximo passo humano = plugar MCP e `sample_safe`.

## 2026-12-02 — Bloco 5: DX Cursor

- **O quê:** RUNBOOK completo; `mcp.json.example` com Compose (`--profile full`) e host Node; README “5 minutos”.
- **Por quê:** D19 + spec 05 DX; fechar caminho até o aceite no Cursor.
- **Antes → Depois:** Tools sem instrução de plug → dois modos documentados.
- **Impacto:** Kayque pode plugar MCP e validar D15; falta Bloco 6 (higiene/remoto).

## 2026-12-02 — Bloco 4: 5 tools + query builder

- **O quê:** `list_tables`, `describe_schema`, `classify_pii`, `sample_safe`, `query_masked`; `src/query/builder.ts`; `src/audit.ts`; smoke `scripts/smoke-sample.mts` no Acme (PII mascarado). 17 testes unitários/integration verdes.
- **Por quê:** Specs 01/03/04; Kayque pediu seguir.
- **Antes → Depois:** DB sem tools → MCP com consulta estruturada mascarada.
- **Impacto:** Aceite D15 quase alcançável via Cursor após Bloco 5 (plugar MCP).

## 2026-12-02 — Bloco 3: DB Postgres + Acme

- **O quê:** `src/db` (`DbClient`, `PostgresDb`, allowlist `public_all`|`yaml`), dep `pg`, `ping` checa DB, integration test `test:db`. Compose `db` sobe com seed Acme validado.
- **Por quê:** Spec 03 + Kayque pediu seguir com Docker disponível.
- **Antes → Depois:** Mask sem banco → leitura tipada do Postgres Acme.
- **Impacto:** Bloco 4 pode implementar as 5 tools sobre `db` + mask.

## 2026-12-02 — Bloco 2: policy + mask

- **O quê:** `src/policy.ts` (YAML/Zod, resolve yaml|heuristic), `src/mask.ts` (partial/redaction/hash), `src/mask.test.ts` (11 testes), dep `yaml`, script `npm test`. Heurística aceita `(?i)` do YAML. `index` carrega policy no boot.
- **Por quê:** Spec 02 + GO contínuo do Kayque.
- **Antes → Depois:** Só ping → motor de máscara testado.
- **Impacto:** Pronto para Bloco 3 (DB) e depois tools que aplicam mask nas rows.

## 2026-12-02 — Bloco 1: skeleton MCP

- **O quê:** `package.json`, `tsconfig`, `src/index.ts` (stdio + `ping`), Dockerfile multi-stage, `.dockerignore`, env `ALLOWLIST_MODE`/`MASK_SALT` no Compose. Build local e `docker compose --profile full build mcp` OK.
- **Por quê:** Gate 0 aceito (GO); primeiro processo MCP real no path.
- **Antes → Depois:** Stub sleep → server Node que escuta stdio.
- **Impacto:** Pronto para Bloco 2 (policy/mask). Tools de dados ainda não existem.

## 2026-12-02 — Readiness: GO Bloco 1

- **O quê:** Revisão specs×DECISIONS×guardrails×fixtures; veredito GO com micro-TBDs não bloqueantes.
- **Por quê:** Kayque pediu ok explícito antes de executar código.
- **Antes → Depois:** Gate 0 “aguardando aceite” → pronto para skeleton.
- **Impacto:** Próximo comando de trabalho = Bloco 1.

## 2026-12-02 — Gate 0: specs + mapa + TODO

- **O quê:** Criados `specs/00-mvp` … `05-acceptance`, `MAP.md`, `TODO.md`, `README` das specs. Atualizados `IMPLEMENTATION-ORDER`, `GUARDRAILS` (heurística runtime + sem SQL texto), comentário da policy, status do README, `context`.
- **Por quê:** Kayque pediu SDD formal antes do código: contratos, mapa mental e backlog completo.
- **Antes → Depois:** Só DECISIONS/perguntas → Gate 0 documentado e rastreável.
- **Impacto:** Implementação segue specs; próximo passo = Bloco 1 skeleton (após aceite opcional).

## 2026-12-02 — Decisões C + E (máscara + DX)

- **O quê:** D17–D20: nome partial keep_first 1; hash sha256+MASK_SALT; free_text só redaction; NULL→null; DX Compose default + host documentado; tom de entrega = diff/o que mudou. `.env.example` ganha `MASK_SALT`.
- **Por quê:** Respostas 7a–10a, 12c, 13b.
- **Antes → Depois:** Máscara/DX em aberto → travados no DECISIONS.
- **Impacto:** Specs/código de mask e RUNBOOK seguem esses defaults.

## 2026-12-02 — Decisões B + 3A no DECISIONS

- **O quê:** Travados Postgres-only no v1 (MySQL fase 2); `query_masked` só estruturado (4b); allowlist 5c; heurística mascara em runtime se fora do YAML (6a); hash no MVP; joins estruturados; D11–D16.
- **Por quê:** Respostas explícitas do Kayque na rodada de definição.
- **Antes → Depois:** D1/D2/D5 genéricos → contratos de consulta/PII alinhados ao produto.
- **Impacto:** Spec de tools não terá SQL livre; mask engine precisa de heurística + hash.

## 2026-12-02 — Respostas A1–A3 (produto)

- **O quê:** Consolidadas respostas: uso pessoal + desenho público/multi-agent; sucesso = `sample_safe` sem PII cru; sem escrita; joins sim; hash sim; MySQL desejado (ainda em discussão vs D1).
- **Por quê:** Rodada de definição SDD.
- **Antes → Depois:** Só bootstrap genérico → intenção de produto mais clara.
- **Impacto:** Próximo = esclarecer “produção” + decidir MySQL no v1 vs fase 2; depois bloco B.

## 2026-12-02 — Fase: entender dor + I/O + perguntas

- **O quê:** Pausa no Gate 0 formal; foco em explicar a ideia do MCP (dor, input/output) e roteiro de perguntas de definição.
- **Por quê:** Kayque quer aprender o “porquê” e definir juntos antes de specs/código.
- **Antes → Depois:** Gate 0 imediato → alinhamento conceitual + Q&A.
- **Impacto:** Specs só depois das respostas consolidadas.

## 2026-12-02 — Gate SDD antes do código

- **O quê:** Diagnóstico do bootstrap (rules/docs) e alinhamento: Spec-Driven Development com `specs/` antes do Bloco 1.
- **Por quê:** Kayque pediu que o desenvolvimento siga conceito de SPEC, não checklist cego.
- **Antes → Depois:** Próximo passo = skeleton Node → próximo passo = Gate 0 (specs + aceite).
- **Impacto:** `IMPLEMENTATION-ORDER` continua válido como ordem de build; specs passam a ser o contrato.

## 2026-12-02 — Handoff: início da implementação hoje

- **O quê:** Context marcado para Kayque abrir este folder e começar o código do server (MVP). Bootstrap permanece intacto.
- **Por quê:** Confirmação de que o desenvolvimento começa hoje neste path.
- **Antes → Depois:** Projeto só preparado → fase de execução ativa.
- **Impacto:** Próximo commit de trabalho = passo 1 da `IMPLEMENTATION-ORDER` (`package.json` + `src/index.ts`).

## 2026-12-02 — Bootstrap do path MCPs

- **O quê:** Criados `AGENTS.md`, `context.md`, `CHANGELOG.md`, `README.md`, `.cursor/rules/` (language, memory, guardrails, docker-first, implementation, agents), `.cursor/mcp.json.example`, `docs/` (DECISIONS, GUARDRAILS, IMPLEMENTATION-ORDER, RUNBOOK), `docker-compose.yml`, `Dockerfile`, `.env.example`, `.gitignore`, `pii-policy.example.yaml`, `fixtures/acme/*.sql`, stub `src/README.md`. Sem código da app.
- **Por quê:** Kayque pediu mover o mapa do Empregos para `Documents\...\MCPs` pronto para outro agente executar.
- **Antes → Depois:** Só README-mapa em Empregos → projeto bootstrapped no path de desenvolvimento.
- **Impacto:** Agente de execução começa no passo 1 de `docs/IMPLEMENTATION-ORDER.md`.
