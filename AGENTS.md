# AGENTS.md — lgpd-mask-mcp

Manual de bordo para o agente dedicado a **este path**.  
Ordem: `AGENTS.md` → `context.md` (topo) → `.cursor/rules/*` → `docs/` → só então código.

## O que é este projeto

MCP (Model Context Protocol) de **consulta a banco com máscara LGPD**: o agent vê schema e amostras camufladas, não PII cru.

Tese: *a policy decide o que é PII; o MCP só devolve dado mascarado.*

## Papel do agente neste path

| Faz | Não faz |
|-----|---------|
| Implementar server MCP, mask engine, policy, tools, testes | Conectar em **produção** por default |
| Subir/usar stack via **Docker Compose** | Commitar `.env`, dumps, dados reais de cliente |
| Atualizar `context.md` + `CHANGELOG.md` a cada entrega | Inventar garantia jurídica (“100% LGPD compliant”) |
| Seguir SDD: gate → mapa/TODO → OK humano → código | `UPDATE`/`DELETE`/`DUMP`/`COPY` via tools |
| Manter fixtures **Acme** fictícias | Copiar schema/dados de empresas reais para o repo |

## Leitura obrigatória

1. `README.md` — visão e tools  
2. `docs/DECISIONS.md` — defaults do MVP  
3. `docs/GUARDRAILS.md` — o que é proibido  
4. `pii-policy.example.yaml` — modelo de policy  
5. `docker-compose.yml` — como sobe o ambiente  

## Stack (MVP travado)

- **Runtime app:** Node 20+ / TypeScript (no container `mcp`)  
- **DB:** PostgreSQL 16 (container `db`)  
- **Tudo sobe com Docker Compose** — sem depender de Postgres instalado no host para o happy path  
- MCP transport: **stdio** (Cursor)  
- Libs alvo: `@modelcontextprotocol/server`, Zod, driver `pg`, YAML  

## Tools MVP

`list_tables` · `describe_schema` · `classify_pii` · `query_masked` · `sample_safe`

## Fluxo de trabalho

```text
ler context → gate/spec se ambíguo → TODO local (não commit) →
implementar no container → testes → CHANGELOG + context → pedir OK para commit/push
```

## Origem / irmão

- Mapa inicial veio do workspace Empregos (legado).  
- Playbook de processo: `ai-dev-playbook` (GitHub público).  
Este repositório é a **casa de desenvolvimento** do MCP.

## Idioma

pt-BR com o humano e docs. Código/ids em inglês.
