/**
 * Smoke: sample_safe path without MCP transport.
 * Requires DATABASE_URL (and optional MASK_SALT) from your local .env — do not hardcode secrets here.
 * Usage: set env from .env, then: npx tsx scripts/smoke-sample.mts
 */
import { loadDbConfigFromEnv, PostgresDb, resolveAllowedTables } from "../src/db/index.js";
import { maskCell } from "../src/mask.js";
import { loadPolicyFromFile, resolveColumn } from "../src/policy.js";
import { assertSafeIdent } from "../src/db/postgres.js";

const policy = loadPolicyFromFile("pii-policy.example.yaml");
const dbConfig = loadDbConfigFromEnv();
const db = new PostgresDb(dbConfig);

try {
  const tables = await resolveAllowedTables(db, policy, dbConfig.allowlistMode);
  console.error("tables:", tables.join(", "));

  const table = "customers";
  const meta = await db.describeTable("public", table);
  const colList = meta.map((c) => `"${assertSafeIdent(c.name)}"`).join(", ");
  const { rows } = await db.query<Record<string, unknown>>(
    `SELECT ${colList} FROM "${table}" LIMIT $1`,
    [3],
  );

  for (const row of rows) {
    const masked: Record<string, unknown> = {};
    for (const [col, val] of Object.entries(row)) {
      const r = resolveColumn(policy, table, col);
      masked[col] = r.pii ? maskCell(val, table, col, { policy }) : val;
    }
    console.error(JSON.stringify(masked));
    if (typeof masked.cpf === "string" && /\d{3}\.\d{3}\.\d{3}/.test(masked.cpf)) {
      throw new Error("CPF appears unmasked");
    }
    if (typeof masked.email === "string" && masked.email === row.email) {
      throw new Error("email appears unmasked");
    }
  }
  console.error("smoke-sample OK");
} finally {
  await db.close();
}
