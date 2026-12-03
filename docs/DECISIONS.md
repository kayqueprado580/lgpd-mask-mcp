# Decisões do MVP (defaults)

Travadas para o agente de execução **não ficar bloqueado**. Kayque pode mudar depois via nova entrada no CHANGELOG + context.

| # | Tema | Decisão MVP |
|---|------|-------------|
| D1 | SGBD | **Postgres 16 only** no v1 (Docker). **MySQL = fase 2** (interface `db` preparada; sem driver no MVP). |
| D2 | Máscara | Strategies: **partial**, **redaction**, **hash**. Nome default: **partial** `keep_first: 1`. CPF/tel/e-mail: partial. `free_text`: **sempre redaction** (sem regex dentro do texto). |
| D3 | Conexão | Variáveis no `.env` (Compose). **Nunca** commitar secrets. App lê `DATABASE_URL`. **Sem default de produção** (Acme/demo). |
| D4 | Limites | `sample_safe` / `query_masked`: max **50** linhas; timeout query **5s**; só SELECT (gerado pelo server). |
| D5 | Classificação PII | **YAML manda** se a coluna está na policy. Se não: **heurística mascara em runtime**. `classify_pii` reporta origem (`yaml` \| `heuristic`). |
| D6 | Nome público | Repo alvo `lgpd-mask-mcp` (publicar só com OK do Kayque). |
| D7 | Relação playbook | Repo **irmão** do `ai-dev-playbook`, não pasta dentro. |
| D8 | Demo | Fixtures **Acme** no Compose (seed SQL). Staging scrubbed = fase 2. |
| D9 | Runtime | App MCP e DB via Docker Compose no happy path. |
| D10 | Transport | stdio para Cursor; logs só em **stderr**. |
| D11 | Forma de query | **Só pedido estruturado** — sem SQL texto do agent. Server monta o SELECT. |
| D12 | Joins | **Permitidos** via estrutura (`joins[]`). |
| D13 | Allowlist | **Acme/demo:** schema `public`. **Outros envs:** tabelas no YAML obrigatórias. |
| D14 | Escrita | **Proibida**. |
| D15 | Sucesso MVP | Cursor + MCP + `sample_safe` em `customers` **sem PII cru**. |
| D16 | Audiência | Kayque + contratos para outros agents / repo público. |
| D17 | Hash | `sha256(valor + MASK_SALT)`; output curto com prefixo (ex. 12 hex). Salt só via env; nunca commitado. |
| D18 | NULL | Devolver `null` (não substituir por máscara). |
| D19 | DX Cursor | Documentar **Compose stdio** e **Node host + DB Docker**; **default = Compose**. |
| D20 | Tom do agente | Entregas: **diff + o que mudou** (sem mini-aula por bloco, salvo pedido). |
