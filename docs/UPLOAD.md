# Checklist — upload / GitHub (web)

Upload pela UI **não respeita** `.gitignore`. Use esta lista.

## Bloquear (não marcar / não zipar)

```text
.env
.env.*          # exceto .env.example
.cursor/mcp.json
.claude/
pii-policy.yaml
node_modules/
dist/
coverage/
*.log
*.dump
*.sql.gz
exports/
data/real/
*.csv
```

## Incluir (essencial)

```text
AGENTS.md
README.md
CHANGELOG.md
context.md
package.json
package-lock.json
tsconfig.json
Dockerfile
docker-compose.yml
.dockerignore
.gitignore
.env.example
pii-policy.example.yaml
.cursor/mcp.json.example
.cursor/rules/
docs/
specs/
fixtures/acme/
src/
scripts/
docker/
```

## Depois do upload

1. Clone/baixe em outra máquina se quiser.  
2. `cp .env.example .env` e ajuste valores **locais**.  
3. Copie `mcp.json.example` → `mcp.json` e troque `<ABSOLUTE_PATH_TO_THIS_REPO>` / placeholders.  
4. `npm install && npm run build && docker compose up -d db`.
