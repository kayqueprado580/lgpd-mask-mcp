# lgpd-mask-mcp

MCP de consulta a banco com **máscara de dados sensíveis (LGPD)** para Cursor/agents.

> Reduz risco de PII no contexto do modelo. **Não substitui** DPO/jurídico.

## O que é este MCP (em 30 segundos)

**MCP** = protocolo para o Cursor falar com um processo externo via **tools**.

Neste projeto o processo é um server Node que:

1. Recebe pedidos do agent (`sample_safe`, `query_masked`, …)  
2. Consulta Postgres **só com SELECT** que **ele mesmo monta** (sem SQL livre do agent)  
3. Aplica a **policy YAML** (máscara)  
4. Devolve JSON **já sem PII cru**

```text
Seu chat no Cursor
    → escolhe uma tool
        → lgpd-mask-mcp (stdio)
            → mask + pii-policy
            → Postgres (Acme demo ou outro .env)
        ← linhas mascaradas
```

## Status

MVP usável localmente (tools + Acme + DX).

## Como usar em 5 minutos (neste repo)

```bash
cp .env.example .env          # edite senhas locais só no .env (não versionado)
docker compose up -d db       # Postgres Acme
npm install
npm run build
npm test                      # opcional
npx tsx scripts/demo-visual.mts  # opcional: HTML em docs/demo/
```

### Plugar no Cursor (este projeto)

1. Copie `.cursor/mcp.json.example` → `.cursor/mcp.json`.  
2. Troque `<ABSOLUTE_PATH_TO_THIS_REPO>` pelo path **local** desta pasta.  
3. No modo host, preencha `<LOCAL_PASSWORD>` / `<LOCAL_MASK_SALT>` (mesmos valores do seu `.env`).  
4. `PII_POLICY_PATH` pode ser relativo ao `cwd` (ex.: `pii-policy.example.yaml`).  
5. Settings → MCP → `lgpd-mask` verde → no chat: *“chame sample_safe na tabela customers”*.

Detalhes: [`docs/RUNBOOK.md`](docs/RUNBOOK.md).

## Usar este MCP em **outro** projeto Cursor

O MCP **não precisa** estar dentro do outro repo. O Cursor só precisa do comando + `cwd`.

```json
{
  "mcpServers": {
    "lgpd-mask": {
      "command": "node",
      "args": ["dist/index.js"],
      "cwd": "<ABSOLUTE_PATH_TO_THIS_REPO>",
      "env": {
        "DATABASE_URL": "postgres://mcp:<LOCAL_PASSWORD>@localhost:5432/acme",
        "PII_POLICY_PATH": "pii-policy.example.yaml",
        "MASK_SALT": "<LOCAL_MASK_SALT>",
        "ALLOWLIST_MODE": "public_all"
      }
    }
  }
}
```

Pré-requisitos: este repo com `npm run build` + DB no ar.  
Banco não-Acme: `ALLOWLIST_MODE=yaml` + `pii-policy.yaml` local (não versionar secrets).

## Tools

| Tool | O que faz |
|------|-----------|
| `ping` | Health: policy + DB |
| `list_tables` | Tabelas na allowlist |
| `describe_schema` | Colunas + flag PII |
| `classify_pii` | yaml vs heurística (sem ler linhas) |
| `sample_safe` | N linhas **já mascaradas** |
| `query_masked` | Pedido **estruturado** (joins/where) + máscara |

## Publicar no GitHub (upload via web)

**Importante:** upload pela interface web **não aplica** `.gitignore`.  
Se mandar uma pasta/ZIP inteira, `.env` e `mcp.json` locais **podem vazar**.

### NÃO enviar

- `.env` / `.env.local`  
- `.cursor/mcp.json` (só o `.example`)  
- `pii-policy.yaml` (só o `.example`)  
- `node_modules/`  
- `dist/`  
- dumps, CSV real, exports  

### Pode enviar

- `src/`, `specs/`, `docs/`, `fixtures/acme/`  
- `.env.example`, `.cursor/mcp.json.example`, `pii-policy.example.yaml`  
- `package.json`, `package-lock.json`, Dockerfiles, rules  

Checklist: [`docs/UPLOAD.md`](docs/UPLOAD.md).

| Ignorado pelo git (quando usar git) | Versionado |
|-------------------------------------|------------|
| `.env`, `.cursor/mcp.json` | `.env.example`, `.cursor/mcp.json.example` |
| `pii-policy.yaml`, `node_modules/`, `dist/` | `src/`, fixtures sintéticas |

`.env.example` traz senha **só de demo local** (`mcp` / valor placeholder) — nunca produção.

## Arquitetura

```text
Cursor  --stdio-->  mcp (Node host ou Compose)
                         |
                         +--> policy YAML + mask engine
                         +--> Postgres (SELECT gerado pelo server)
```

## Specs

- Contratos: [`specs/`](specs/)  
- Defaults: [`docs/DECISIONS.md`](docs/DECISIONS.md)  
- Runbook: [`docs/RUNBOOK.md`](docs/RUNBOOK.md)

## Autor

Kayque Prado — artefato 2026 + uso com legado/banco sob LGPD.
