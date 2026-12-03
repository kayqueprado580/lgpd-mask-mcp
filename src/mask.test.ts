import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import { applyStrategy, maskCell, MaskConfigError } from "./mask.js";
import { loadPolicyFromString, resolveColumn } from "./policy.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const exampleYaml = readFileSync(path.join(root, "pii-policy.example.yaml"), "utf8");

describe("mask engine", () => {
  const policy = loadPolicyFromString(exampleYaml);
  const salt = "test_salt_fixed";

  it("CPF partial keep_last 2", () => {
    const out = maskCell("529.982.247-25", "customers", "cpf", { policy });
    assert.equal(out, "***.***.***-25");
  });

  it("email partial preserves domain", () => {
    const out = maskCell("ana.souza@example.com", "customers", "email", { policy });
    assert.equal(out, "a********@example.com");
  });

  it("phone partial keep_last 4", () => {
    const out = maskCell("11999990001", "customers", "phone", { policy });
    assert.equal(out, "*******0001");
  });

  it("name keep_first 1", () => {
    const out = maskCell("Ana Souza", "customers", "full_name", { policy });
    assert.equal(out, "A********");
  });

  it("free_text always redaction", () => {
    const out = maskCell("Cliente VIP fictício", "customers", "notes", { policy });
    assert.equal(out, "[REDACTED]");
  });

  it("hash stable with fixed salt", () => {
    const rule = {
      pii: "cpf",
      strategy: "hash" as const,
    };
    const a = applyStrategy("123", rule, { redactionToken: "[REDACTED]", maskSalt: salt });
    const b = applyStrategy("123", rule, { redactionToken: "[REDACTED]", maskSalt: salt });
    assert.equal(a, b);
    assert.match(String(a), /^h:[0-9a-f]{12}$/);
  });

  it("hash without salt throws", () => {
    assert.throws(
      () =>
        applyStrategy("123", { pii: "cpf", strategy: "hash" }, { redactionToken: "[REDACTED]" }),
      MaskConfigError,
    );
  });

  it("NULL → null", () => {
    assert.equal(maskCell(null, "customers", "notes", { policy }), null);
    assert.equal(maskCell(undefined, "customers", "email", { policy }), null);
  });

  it("YAML overrides heuristic (email → redaction)", () => {
    const override = loadPolicyFromString(`
version: 1
defaults:
  strategy: partial
  redaction_token: "[REDACTED]"
tables:
  customers:
    columns:
      email:
        pii: email
        strategy: redaction
heuristics:
  enabled: true
  patterns:
    - name: email_like
      match_column: "(?i)email"
      strategy: partial
`);
    const resolved = resolveColumn(override, "customers", "email");
    assert.equal(resolved.source, "yaml");
    assert.equal(resolved.strategy, "redaction");
    const out = maskCell("ana@example.com", "customers", "email", { policy: override });
    assert.equal(out, "[REDACTED]");
  });

  it("heuristic applies when column not in YAML", () => {
    const resolved = resolveColumn(policy, "customers", "backup_email");
    assert.equal(resolved.source, "heuristic");
    assert.equal(resolved.pii, true);
    const out = maskCell("secret.user@acme.test", "customers", "backup_email", { policy });
    assert.equal(out, "s**********@acme.test");
  });

  it("non-PII column passes through", () => {
    assert.equal(maskCell(42, "customers", "id", { policy }), 42);
  });
});
