# Spec 02 — Mask engine + policy

## Policy

- Arquivo: `PII_POLICY_PATH` (Compose default: `pii-policy.example.yaml`).  
- Schema alinhado a `pii-policy.example.yaml` (`version`, `defaults`, `tables.*.columns`, `heuristics`).  
- **YAML manda** quando `tables.<t>.columns.<c>` existe.

## Strategies

| Strategy | Comportamento |
|----------|----------------|
| `partial` | Preserva `keep_first` / `keep_last` (chars ou dígitos conforme tipo); resto `*` |
| `redaction` | Token fixo (`defaults.redaction_token` ou `[REDACTED]`) |
| `hash` | `sha256(String(value) + MASK_SALT)`; output `h:` + 12 hex primeiros. Sem `MASK_SALT` → erro claro na tool que precisar hash |

## Tipos PII (orientação de partial)

| `pii` | Partial default (se strategy partial) |
|-------|----------------------------------------|
| `name` | `keep_first: 1`, `keep_last: 0` (ex. `M***`) |
| `email` | preserva domínio; mascara local-part (ex. `m***@acme.test`) |
| `cpf` | `keep_last: 2` nos dígitos |
| `phone` | `keep_last: 4` nos dígitos |
| `address` | preferir redaction na policy |
| `free_text` | **sempre** redaction no engine se tipo free_text (D2/D9a) — ignorar partial se alguém configurar errado |

## Heurística (runtime)

Se coluna **não** está no YAML e `heuristics.enabled`:

1. Testar `match_column` (regex) na ordem da lista.  
2. Primeiro match → aplicar `strategy` / keep_* do pattern.  
3. Sem match → não mascara.

`classify_pii` e `describe_schema` devem expor `source: heuristic` quando aplicável.

## NULL (D18)

`null` / `undefined` de DB → `null` no JSON. Não mascarar.

## Não-string

Números/bool/dates não-PII: passar. Se coluna PII com valor não-string: `String(value)` antes da strategy (exceto null).

## Testes unitários obrigatórios

- CPF partial keep_last 2  
- Email partial  
- Phone partial keep_last 4  
- Name keep_first 1  
- Redaction free_text  
- Hash estável com salt fixo de teste  
- NULL → null  
- YAML override: coluna que casaria heurística mas YAML diz redaction → redaction  
