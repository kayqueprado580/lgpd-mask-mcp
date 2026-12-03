import { Pool } from "pg";
import type { ColumnMeta, DbClient, DbConfig, QueryResult } from "./types.js";

const IDENT = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function assertSafeIdent(name: string, label = "identifier"): string {
  if (!IDENT.test(name)) {
    throw new Error(`illegal ${label}: ${name}`);
  }
  return name;
}

export class PostgresDb implements DbClient {
  private readonly pool: Pool;
  private readonly queryTimeoutMs: number;

  constructor(config: DbConfig) {
    this.queryTimeoutMs = config.queryTimeoutMs;
    this.pool = new Pool({
      connectionString: config.databaseUrl,
      max: 5,
      connectionTimeoutMillis: 5_000,
    });
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<QueryResult<T>> {
    const client = await this.pool.connect();
    try {
      await client.query(`SET statement_timeout TO ${Math.max(1, this.queryTimeoutMs)}`);
      const result = await client.query(sql, params);
      return {
        rows: result.rows as T[],
        rowCount: result.rowCount ?? result.rows.length,
      };
    } finally {
      client.release();
    }
  }

  async listTables(schema = "public"): Promise<string[]> {
    const s = assertSafeIdent(schema, "schema");
    const { rows } = await this.query<{ table_name: string }>(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = $1 AND table_type = 'BASE TABLE'
       ORDER BY table_name`,
      [s],
    );
    return rows.map((r) => r.table_name);
  }

  async describeTable(schema: string, table: string): Promise<ColumnMeta[]> {
    const s = assertSafeIdent(schema, "schema");
    const t = assertSafeIdent(table, "table");
    const { rows } = await this.query<{
      column_name: string;
      data_type: string;
      is_nullable: string;
    }>(
      `SELECT column_name, data_type, is_nullable
       FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = $2
       ORDER BY ordinal_position`,
      [s, t],
    );
    return rows.map((r) => ({
      name: r.column_name,
      dataType: r.data_type,
      isNullable: r.is_nullable === "YES",
    }));
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

export function loadDbConfigFromEnv(): DbConfig {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is required (copy .env.example → .env; do not commit .env)");
  }
  const queryTimeoutMs = Number(process.env.QUERY_TIMEOUT_MS ?? 5000);
  const maxRows = Number(process.env.MAX_ROWS ?? 50);
  const allowlistMode = process.env.ALLOWLIST_MODE === "yaml" ? "yaml" : "public_all";
  return {
    databaseUrl,
    queryTimeoutMs: Number.isFinite(queryTimeoutMs) ? queryTimeoutMs : 5000,
    maxRows: Number.isFinite(maxRows) ? maxRows : 50,
    allowlistMode,
  };
}
