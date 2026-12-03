# Spec 03 — Query safety (estruturado)

O agent **nunca** envia SQL. O server valida o pedido e **gera** um único `SELECT`.

## Allowlist (D13)

| Modo | Quando | Tabelas ok |
|------|--------|------------|
| `public_all` | Demo Acme / flag env `ALLOWLIST_MODE=public_all` (default no Compose Acme) | Todas em `information_schema` schema `public` (base tables) |
| `yaml` | Outros envs / `ALLOWLIST_MODE=yaml` | Chaves de `tables:` na policy (obrigatório; vazio = erro) |

Toda tabela em `from` / `joins[].table` deve passar na allowlist.

## Identificadores

Permitidos apenas: `[a-zA-Z_][a-zA-Z0-9_]*` para schema/table/column.  
Proibido: espaços, aspas no input, `*`, subqueries, `;`, comentários.

Colunas no SELECT: lista explícita (sem `SELECT *` no MVP de `query_masked`).  
`sample_safe` pode selecionar todas as colunas da tabela **após** introspectar schema, ainda passando pelo mask.

## Joins (D12)

- Tipos: `inner` | `left`  
- `on.left` / `on.right` = `table.column` ambos allowlisted  
- Sem join conditions arbitrárias (só igualdade entre duas colunas)

## Where

- Só ops da spec 01  
- Valores via **parâmetros** (`$1`, `$2`…) — nunca concatenar string crua no SQL  
- `like`: valor é parâmetro; server não adiciona `%` automático (agent manda o pattern)

## Limites

- `LIMIT` sempre aplicado; cap **50**  
- Statement timeout **5000 ms** (session/`SET` ou equivalente no client `pg`)  
- Uma statement por chamada

## Proibido (rejeitar na validação)

Qualquer tentativa de DDL/DML; múltiplas statements; SQL raw; funções perigosas no pedido (não há campo para expressões — só colunas nomeadas).

## Interface DB (D1)

```ts
// espírito — nomes finais livres desde que testáveis
interface DbClient {
  query<T>(sql: string, params: unknown[]): Promise<{ rows: T[]; rowCount: number }>;
  listTables(schema: string): Promise<string[]>;
  describeTable(schema: string, table: string): Promise<ColumnMeta[]>;
}
```

MVP: implementação Postgres. MySQL = outra classe, mesma interface (fase 2).
