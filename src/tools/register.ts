import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { audit } from "../audit.js";
import {
  AllowlistError,
  assertTableAllowed,
  type DbClient,
  type DbConfig,
  resolveAllowedTables,
} from "../db/index.js";
import { maskCell, MaskConfigError } from "../mask.js";
import { resolveColumn, type PiiPolicy } from "../policy.js";
import { buildSelect, QueryBuildError } from "../query/builder.js";
import { assertSafeIdent } from "../db/postgres.js";

function textJson(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorJson(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  const code =
    err instanceof AllowlistError
      ? err.code
      : err instanceof QueryBuildError
        ? err.code
        : err instanceof MaskConfigError
          ? "MASK_CONFIG"
          : "ERROR";
  return textJson({ ok: false, error_code: code, message });
}

/** Row keys from builder use `table__column`; bare sample_safe uses `column`. */
function parseTableColumnKey(
  key: string,
  fallbackTable: string,
): { table: string; column: string; outKey: string } {
  const i = key.indexOf("__");
  if (i !== -1) {
    const table = key.slice(0, i);
    const column = key.slice(i + 2);
    return { table, column, outKey: `${table}.${column}` };
  }
  const dot = key.indexOf(".");
  if (dot !== -1) {
    return {
      table: key.slice(0, dot),
      column: key.slice(dot + 1),
      outKey: key,
    };
  }
  return { table: fallbackTable, column: key, outKey: key };
}

export function registerTools(
  server: McpServer,
  deps: {
    db: DbClient;
    policy: PiiPolicy;
    dbConfig: DbConfig;
    maskSalt?: string;
  },
): void {
  const { db, policy, dbConfig } = deps;
  const maskOpts = { policy, maskSalt: deps.maskSalt };

  server.tool(
    "list_tables",
    "List allowlisted tables in the connected database.",
    {
      schema: z.string().optional().describe("Schema name (default public)"),
    },
    async ({ schema }) => {
      const started = Date.now();
      const sch = schema ?? "public";
      try {
        assertSafeIdent(sch, "schema");
        const tables = await resolveAllowedTables(db, policy, dbConfig.allowlistMode, sch);
        audit({
          tool: "list_tables",
          tables,
          row_count: tables.length,
          duration_ms: Date.now() - started,
          ok: true,
        });
        return textJson({
          tables,
          schema: sch,
          allowlist_mode: dbConfig.allowlistMode,
        });
      } catch (err) {
        audit({
          tool: "list_tables",
          tables: [],
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: false,
          error_code: err instanceof AllowlistError ? err.code : "ERROR",
        });
        return errorJson(err);
      }
    },
  );

  server.tool(
    "describe_schema",
    "Describe columns for an allowlisted table, with PII flags from policy/heuristics.",
    {
      table: z.string(),
      schema: z.string().optional(),
    },
    async ({ table, schema }) => {
      const started = Date.now();
      const sch = schema ?? "public";
      try {
        assertSafeIdent(sch, "schema");
        assertSafeIdent(table, "table");
        const allowed = new Set(
          await resolveAllowedTables(db, policy, dbConfig.allowlistMode, sch),
        );
        assertTableAllowed(table, allowed);
        const cols = await db.describeTable(sch, table);
        const columns = cols.map((c) => {
          const resolved = resolveColumn(policy, table, c.name);
          return {
            name: c.name,
            data_type: c.dataType,
            pii: resolved.pii,
            ...(resolved.pii
              ? {
                  pii_type: resolved.piiType,
                  strategy: resolved.strategy,
                  source: resolved.source,
                }
              : { source: resolved.source }),
          };
        });
        audit({
          tool: "describe_schema",
          tables: [table],
          row_count: columns.length,
          duration_ms: Date.now() - started,
          ok: true,
        });
        return textJson({ table, schema: sch, columns });
      } catch (err) {
        audit({
          tool: "describe_schema",
          tables: [table],
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: false,
          error_code: err instanceof AllowlistError ? err.code : "ERROR",
        });
        return errorJson(err);
      }
    },
  );

  server.tool(
    "classify_pii",
    "Classify columns as PII using YAML policy and heuristics (no row data).",
    {
      table: z.string(),
      columns: z.array(z.string()).optional(),
    },
    async ({ table, columns }) => {
      const started = Date.now();
      try {
        assertSafeIdent(table, "table");
        const allowed = new Set(
          await resolveAllowedTables(db, policy, dbConfig.allowlistMode),
        );
        assertTableAllowed(table, allowed);

        let colNames = columns;
        if (!colNames?.length) {
          const meta = await db.describeTable("public", table);
          colNames = meta.map((c) => c.name);
        }

        const result = colNames.map((name) => {
          assertSafeIdent(name, "column");
          const resolved = resolveColumn(policy, table, name);
          return {
            column: name,
            pii: resolved.pii,
            pii_type: resolved.piiType,
            strategy: resolved.strategy,
            source: resolved.source,
          };
        });

        audit({
          tool: "classify_pii",
          tables: [table],
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: true,
        });
        return textJson({ table, columns: result });
      } catch (err) {
        audit({
          tool: "classify_pii",
          tables: [table],
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: false,
          error_code: err instanceof AllowlistError ? err.code : "ERROR",
        });
        return errorJson(err);
      }
    },
  );

  server.tool(
    "sample_safe",
    "Return up to N rows from a table with PII columns masked.",
    {
      table: z.string(),
      limit: z.number().int().optional(),
    },
    async ({ table, limit }) => {
      const started = Date.now();
      try {
        assertSafeIdent(table, "table");
        const allowed = new Set(
          await resolveAllowedTables(db, policy, dbConfig.allowlistMode),
        );
        assertTableAllowed(table, allowed);

        const lim = limit ?? 10;
        if (!Number.isFinite(lim) || lim < 1) {
          throw new QueryBuildError("limit must be >= 1", "LIMIT");
        }
        if (lim > dbConfig.maxRows) {
          throw new QueryBuildError(`limit exceeds max ${dbConfig.maxRows}`, "LIMIT");
        }

        const meta = await db.describeTable("public", table);
        if (meta.length === 0) {
          throw new QueryBuildError(`table has no columns: ${table}`, "QUERY_BUILD");
        }
        const colList = meta.map((c) => `"${assertSafeIdent(c.name)}"`).join(", ");
        const sql = `SELECT ${colList} FROM "${assertSafeIdent(table)}" LIMIT $1`;
        const { rows, rowCount } = await db.query<Record<string, unknown>>(sql, [lim]);

        const maskedColumnsSet = new Set<string>();
        const maskedRows = rows.map((row) => {
          const out: Record<string, unknown> = {};
          for (const [col, val] of Object.entries(row)) {
            const resolved = resolveColumn(policy, table, col);
            if (resolved.pii) {
              out[col] = maskCell(val, table, col, maskOpts);
              maskedColumnsSet.add(col);
            } else {
              out[col] = val === undefined ? null : val;
            }
          }
          return out;
        });

        audit({
          tool: "sample_safe",
          tables: [table],
          row_count: rowCount,
          duration_ms: Date.now() - started,
          ok: true,
        });
        return textJson({
          table,
          limit: lim,
          row_count: rowCount,
          rows: maskedRows,
          masked_columns: [...maskedColumnsSet],
        });
      } catch (err) {
        audit({
          tool: "sample_safe",
          tables: [table],
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: false,
          error_code:
            err instanceof AllowlistError
              ? err.code
              : err instanceof QueryBuildError
                ? err.code
                : "ERROR",
        });
        return errorJson(err);
      }
    },
  );

  const whereOp = z.enum([
    "eq",
    "neq",
    "gt",
    "gte",
    "lt",
    "lte",
    "like",
    "is_null",
    "is_not_null",
  ]);

  server.tool(
    "query_masked",
    "Run a structured SELECT (no raw SQL) with joins/where; PII columns are masked.",
    {
      from: z.string(),
      columns: z.array(z.string()).min(1),
      joins: z
        .array(
          z.object({
            type: z.enum(["inner", "left"]),
            table: z.string(),
            on: z.object({ left: z.string(), right: z.string() }),
          }),
        )
        .optional(),
      where: z
        .array(
          z.object({
            column: z.string(),
            op: whereOp,
            value: z.unknown().optional(),
          }),
        )
        .optional(),
      order_by: z
        .array(
          z.object({
            column: z.string(),
            direction: z.enum(["asc", "desc"]).optional(),
          }),
        )
        .optional(),
      limit: z.number().int().optional(),
    },
    async (input) => {
      const started = Date.now();
      let tables: string[] = [input.from];
      try {
        const allowed = new Set(
          await resolveAllowedTables(db, policy, dbConfig.allowlistMode),
        );
        const built = buildSelect(input, allowed, dbConfig.maxRows);
        tables = built.tables;
        const { rows, rowCount } = await db.query<Record<string, unknown>>(
          built.sql,
          built.params,
        );

        const maskedColumnsSet = new Set<string>();
        const maskedRows = rows.map((row) => {
          const out: Record<string, unknown> = {};
          for (const [key, val] of Object.entries(row)) {
            const { table, column, outKey } = parseTableColumnKey(key, input.from);
            const resolved = resolveColumn(policy, table, column);
            if (resolved.pii) {
              out[outKey] = maskCell(val, table, column, maskOpts);
              maskedColumnsSet.add(outKey);
            } else {
              out[outKey] = val === undefined ? null : val;
            }
          }
          return out;
        });

        audit({
          tool: "query_masked",
          tables,
          row_count: rowCount,
          duration_ms: Date.now() - started,
          ok: true,
          where_count: built.whereCount,
        });
        return textJson({
          from: input.from,
          limit: built.limit,
          row_count: rowCount,
          rows: maskedRows,
          masked_columns: [...maskedColumnsSet],
          request: {
            from: input.from,
            columns: input.columns,
            joins: input.joins ?? [],
            where_count: built.whereCount,
            order_by: input.order_by ?? [],
          },
        });
      } catch (err) {
        audit({
          tool: "query_masked",
          tables,
          row_count: 0,
          duration_ms: Date.now() - started,
          ok: false,
          error_code:
            err instanceof AllowlistError
              ? err.code
              : err instanceof QueryBuildError
                ? err.code
                : "ERROR",
        });
        return errorJson(err);
      }
    },
  );
}
