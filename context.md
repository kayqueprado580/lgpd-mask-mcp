# Context — lgpd-mask-mcp

## Agora (2026-12-02)

- Build/reload pedido: DB up, `npm run build` OK, imagem Docker `mcp` rebuilt.
- Reload Window do Cursor: agente não alcançou a janela (outro monitor / foco) — Kayque precisa dar Ctrl+Shift+P → Reload.
- Upload web: `docs/UPLOAD.md`.

## Em discussão

- Kayque fará upload via web UI do GitHub.

## Decidido

- Placeholders em examples; `.env` obrigatório para Compose/app.

## Pendente

- [ ] Kayque: ao zipar, excluir lista de UPLOAD.md
- [ ] Confirmar MCP no Cursor após reload se mexeu no mcp.json

## Últimas falas

- Kayque: path absoluto e env não podem subir; upload de uma vez via web.

## Próximo passo

1. Revisar `docs/UPLOAD.md` antes de enviar.  
2. Não incluir `.env` nem `.cursor/mcp.json` no ZIP.
