import type { PiiPolicy } from "../policy.js";
import { listPolicyTables } from "../policy.js";
import type { AllowlistMode, DbClient } from "./types.js";

export class AllowlistError extends Error {
  readonly code = "ALLOWLIST";
  constructor(message: string) {
    super(message);
    this.name = "AllowlistError";
  }
}

export async function resolveAllowedTables(
  db: DbClient,
  policy: PiiPolicy,
  mode: AllowlistMode,
  schema = "public",
): Promise<string[]> {
  if (mode === "yaml") {
    const tables = listPolicyTables(policy);
    if (tables.length === 0) {
      throw new AllowlistError("ALLOWLIST_MODE=yaml requires tables in policy YAML");
    }
    return tables;
  }
  return db.listTables(schema);
}

export function assertTableAllowed(table: string, allowed: Set<string>): void {
  if (!allowed.has(table)) {
    throw new AllowlistError(`table not allowed: ${table}`);
  }
}

export function parseAllowlistMode(raw: string | undefined): AllowlistMode {
  if (raw === "yaml") return "yaml";
  return "public_all";
}
