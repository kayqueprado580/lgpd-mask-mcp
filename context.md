# Context — lgpd-mask-mcp

## Agora (2026-12-03)

- Branch `tech/restore-packaging-cursor-dx` **pushed** e PR-ready.
- Conteúdo: packaging omitido do MVP (`package.json`, ignores, `.env.example`), Cursor rules/example, testes com entrypoints explícitos, ignores endurecidos.
- `.gitignore` / `.dockerignore`: bloqueiam `.env*`, `pii-policy.yaml`, dumps/CSV, `.claude/`, `.cursor/*` local; allowlist só `mcp.json.example` + `rules/`.
- Stack: `db` healthy, imagem `mcp` OK, 17 testes + smoke OK (PII mascarado).
- `main` local = `origin/main`; entrega só via PR.

## Em discussão

- (nenhum)

## Decidido

- Placeholders em examples; `.env` obrigatório para Compose/app.
- Entrega em branch `tech/` + PR manual (sem push direto em `main`).

## Pendente

- [ ] Kayque: abrir PR (título/descrição no chat)
- [ ] Kayque: ao zipar/upload, excluir lista de `docs/UPLOAD.md`
- [ ] Confirmar MCP no Cursor após reload se mexeu no mcp.json

## Últimas falas

- Kayque: incrementar changelog/context, commits, push da branch; título e descrição do PR no final.

## Próximo passo

1. Abrir PR: `tech/restore-packaging-cursor-dx` → `main`.  
2. Após merge: plugar MCP no Cursor e validar `sample_safe`.
