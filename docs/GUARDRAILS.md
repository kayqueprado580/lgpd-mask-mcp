# Guardrails (não negociáveis)

## Proibido

1. Default de conexão apontando para **produção** ou banco de cliente real.  
2. Tools que executem `INSERT`/`UPDATE`/`DELETE`/`DROP`/`TRUNCATE`/`COPY`/`ALTER`.  
3. Devolver coluna marcada como PII **sem máscara**.  
4. Commitar `.env`, dumps `.sql` com dado real, exports CSV de pessoa.  
5. Copiar schema/dados de projetos de empresa (Legal, Deep clientes, etc.) para este repo.  
6. Afirmar no README que o produto “garante conformidade LGPD”. Texto certo: **reduz risco**.  
7. `console.log` no stdio do MCP (corrompe o protocolo). Usar stderr.  

## Obrigatório

1. Allowlist de tabelas (config ou policy; modo Acme `public_all` vs `yaml`).  
2. Policy YAML versionada (`pii-policy.example.yaml` → `pii-policy.yaml` local).  
3. Limite de linhas + timeout em toda query; **sem SQL texto do agent** (builder estruturado).  
4. Log de auditoria mínimo (tool, tabela, qtd linhas, timestamp) — sem gravar PII no log.  
5. Fixtures Acme apenas com dados **sintéticos**.  
6. Coluna no YAML: YAML manda. Coluna fora do YAML: heurística **mascara em runtime** se casar.  

## Exceções

- Staging scrubbed pessoal do Kayque: só se ele autorizar e **nunca** versionar o dump.
