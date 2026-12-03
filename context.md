# Context — lgpd-mask-mcp

## Agora (2026-12-03)

- Branch `tech/restore-packaging-cursor-dx` (packaging + Cursor DX + docs + ignores endurecidos).
- `.gitignore` / `.dockerignore`: secrets, `.cursor/mcp.json`, dumps; allowlist só `mcp.json.example` + `rules/`.
- Stack verificada: `db` healthy, imagem `mcp` rebuilt OK após dockerignore.
- Testes: 17 unit/integration + `test:db` + `smoke-sample` OK (PII mascarado).
- `main` local alinhada a `origin/main`; entrega via PR (Kayque abre manualmente).
- Host sem Node no PATH — happy path via Docker (`compose` + `node:20-alpine` para testes).

## Em discussão

- (nenhum)

## Decidido

- Placeholders em examples; `.env` obrigatório para Compose/app.
- Entrega desta restauração em branch `tech/` + PR (não push direto em `main`).

## Pendente

- [ ] Kayque: abrir PR com título/descrição fornecidos no chat
- [ ] Kayque: ao zipar/upload, excluir lista de `docs/UPLOAD.md`
- [ ] Confirmar MCP no Cursor após reload se mexeu no mcp.json

## Últimas falas

- Kayque: nova branch `tech/…`, commits, push; PR manual com título/descrição.

## Próximo passo

1. Kayque abre o PR no GitHub.  
2. Após merge: plugar MCP no Cursor e validar `sample_safe`.
