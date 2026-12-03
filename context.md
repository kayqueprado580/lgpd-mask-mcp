# Context — lgpd-mask-mcp

## Agora (2026-12-03)

- Stack verificada: `db` healthy, imagem `mcp` built, `tsc` OK.
- Testes: 17 unit/integration + `test:db` + `smoke-sample` OK (PII mascarado).
- Commitados em `main` os artefatos que faltavam do MVP inicial (`package.json`, ignores, `.env.example`, Cursor rules/example).
- Host sem Node no PATH — happy path via Docker (`compose` + `node:20-alpine` para testes).

## Em discussão

- (nenhum)

## Decidido

- Placeholders em examples; `.env` obrigatório para Compose/app.
- Commits conventional direto em `main` (pedido explícito do Kayque).

## Pendente

- [ ] Kayque: ao zipar/upload, excluir lista de `docs/UPLOAD.md`
- [ ] Confirmar MCP no Cursor após reload se mexeu no mcp.json
- [ ] Push remoto só com OK explícito (commits locais feitos)

## Últimas falas

- Kayque: subir containers, build, testes e commits em main (conventional).

## Próximo passo

1. Pedir OK para `git push origin main` se quiser remoto.  
2. Plugar MCP no Cursor e validar `sample_safe`.
