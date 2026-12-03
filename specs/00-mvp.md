# Spec 00 — MVP

## Problema

Agents com acesso a SQL expõem PII (CPF, e-mail, telefone, nome) no contexto do modelo.  
Este MCP é um **porteiro de leitura**: schema + amostras/consultas **já mascaradas**.

## Tese

A **policy YAML** decide o que é PII (quando listado).  
Heurística cobre colunas **não** listadas.  
O MCP **nunca** devolve PII cru quando regra/heurística aplica.  
Claim público: **reduz risco** — não “garante conformidade LGPD”.

## Escopo v1 (dentro)

- MCP stdio, Node 20+, TypeScript, Zod  
- Postgres 16 via Docker Compose (+ app no Compose)  
- 5 tools MVP  
- Policy YAML + mask (partial / redaction / hash)  
- Query **só estruturada** (server monta SELECT; joins via estrutura)  
- Fixtures Acme sintéticas  
- Auditoria mínima em stderr sem PII  
- Interface `db` preparada para MySQL futuro (sem implementar driver)

## Fora do v1

- MySQL driver / fixtures MySQL  
- Escrita (INSERT/UPDATE/DELETE/DDL)  
- SQL texto livre do agent  
- Default de conexão para produção / cliente real  
- Staging scrubbed versionado no git  
- Extração de PII *dentro* de free_text (regex em notas)  
- UI web, OAuth, multi-tenant SaaS

## Sucesso (D15)

Kayque (ou outro agent) no Cursor:

1. Sobe stack (Compose).  
2. Plug MCP (default Compose stdio).  
3. Chama `sample_safe` em `customers`.  
4. **Não** vê CPF/e-mail/nome/telefone/notes crus.

## Audiência (D16)

Uso inicial: Kayque. Contratos estáveis para outros agents + README público.
