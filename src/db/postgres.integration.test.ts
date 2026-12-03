import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { loadPolicyFromFile } from "../policy.js";
import { resolveAllowedTables } from "./allowlist.js";
import { loadDbConfigFromEnv, PostgresDb } from "./postgres.js";

/** Skips when DB unreachable — set DATABASE_URL or use Compose Acme on localhost:5432. */
async function dbReachable(): Promise<boolean> {
  try {
    const db = new PostgresDb(loadDbConfigFromEnv());
    await db.query("SELECT 1 AS ok");
    await db.close();
    return true;
  } catch {
    return false;
  }
}

const reachable = await dbReachable();

describe("postgres integration", { skip: !reachable }, () => {
  it("lists Acme tables and describes customers", async () => {
    const config = loadDbConfigFromEnv();
    const db = new PostgresDb(config);
    try {
      const tables = await db.listTables("public");
      assert.ok(tables.includes("customers"));
      assert.ok(tables.includes("orders"));

      const cols = await db.describeTable("public", "customers");
      const names = cols.map((c) => c.name);
      assert.ok(names.includes("cpf"));
      assert.ok(names.includes("email"));

      const { rowCount } = await db.query("SELECT id FROM customers LIMIT $1", [2]);
      assert.ok(rowCount >= 1);

      const policy = loadPolicyFromFile("pii-policy.example.yaml");
      const allowed = await resolveAllowedTables(db, policy, "public_all");
      assert.ok(allowed.includes("customers"));
    } finally {
      await db.close();
    }
  });
});
