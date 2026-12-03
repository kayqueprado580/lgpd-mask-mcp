# Runbook — lgpd-mask-mcp

## Pré-requisitos

- Docker Desktop (ou engine + Compose v2)
- Node 20+ (só para modo host)
- Cursor (para plugar MCP)

## Subir o banco Acme

```bash
cd lgpd-mask-mcp
cp .env.example .env   # valores locais; arquivo .env não versionar / não zipar
docker compose up -d db
docker compose exec db psql -U mcp -d acme -c '\dt'
```

Deve listar `customers` e `orders`.

## Modo A — Cursor via Compose

1. Build:

```bash
docker compose --profile full build mcp
```

2. Copie `.cursor/mcp.json.example` → `.cursor/mcp.json`.  
3. Em `lgpd-mask`, troque `cwd` de `<ABSOLUTE_PATH_TO_THIS_REPO>` pelo path local do repo.  
4. Settings → MCP → reinicie o server → `sample_safe` em `customers`.

## Modo B — Node no host + DB no Docker

```bash
docker compose up -d db
npm install
npm run build
```

Defina env a partir do seu `.env` (PowerShell exemplo):

```powershell
# leia do .env local — não hardcode path de usuário em arquivos versionados
$env:DATABASE_URL = "postgres://mcp:<LOCAL_PASSWORD>@localhost:5432/acme"
$env:PII_POLICY_PATH = "pii-policy.example.yaml"   # relativo ao cwd do repo
$env:MASK_SALT = "<LOCAL_MASK_SALT>"
$env:ALLOWLIST_MODE = "public_all"
node dist/index.js
```

No Cursor (modo host): mesmo `cwd` absoluto local + env do example com placeholders preenchidos.

## Smoke sem Cursor

```bash
npm test
# com DATABASE_URL apontando no Acme local:
npx tsx scripts/smoke-sample.mts
```

## Inspector

```bash
npx @modelcontextprotocol/inspector docker compose --profile full run --rm -T mcp
```

(rode a partir da pasta do repo)

## Logs / auditoria

Eventos de tool: **stderr**, uma linha JSON (`tool`, `tables`, `row_count`, `duration_ms`, `ok`). Sem PII / sem secrets.

## Parar

```bash
docker compose --profile full down
```
