import { assertSafeIdent } from "../db/postgres.js";

export type JoinType = "inner" | "left";
export type WhereOp =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "like"
  | "is_null"
  | "is_not_null";

export interface StructuredQuery {
  from: string;
  columns: string[];
  joins?: Array<{
    type: JoinType;
    table: string;
    on: { left: string; right: string };
  }>;
  where?: Array<{
    column: string;
    op: WhereOp;
    value?: unknown;
  }>;
  order_by?: Array<{ column: string; direction?: "asc" | "desc" }>;
  limit?: number;
}

export interface BuiltQuery {
  sql: string;
  params: unknown[];
  /** Output column keys as returned (table.column or column) */
  resultColumns: Array<{ key: string; table: string; column: string }>;
  tables: string[];
  whereCount: number;
  limit: number;
}

export class QueryBuildError extends Error {
  readonly code: string;
  constructor(message: string, code = "QUERY_BUILD") {
    super(message);
    this.name = "QueryBuildError";
    this.code = code;
  }
}

function parseQualified(
  raw: string,
  defaultTable: string | null,
  allowBare: boolean,
): { table: string; column: string; key: string } {
  const parts = raw.split(".");
  if (parts.length === 1) {
    if (!allowBare || !defaultTable) {
      throw new QueryBuildError(`column must be table.column: ${raw}`, "IDENT");
    }
    const column = assertSafeIdent(parts[0]!, "column");
    return { table: defaultTable, column, key: column };
  }
  if (parts.length !== 2) {
    throw new QueryBuildError(`illegal column ref: ${raw}`, "IDENT");
  }
  const table = assertSafeIdent(parts[0]!, "table");
  const column = assertSafeIdent(parts[1]!, "column");
  return { table, column, key: `${table}.${column}` };
}

function quoteIdent(name: string): string {
  return `"${assertSafeIdent(name)}"`;
}

function qualify(table: string, column: string): string {
  return `${quoteIdent(table)}.${quoteIdent(column)}`;
}

const OP_SQL: Record<Exclude<WhereOp, "is_null" | "is_not_null">, string> = {
  eq: "=",
  neq: "<>",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  like: "LIKE",
};

export function clampLimit(limit: number | undefined, maxRows: number, defaultLimit = 10): number {
  const n = limit ?? defaultLimit;
  if (!Number.isFinite(n) || n < 1) {
    throw new QueryBuildError("limit must be >= 1", "LIMIT");
  }
  if (n > maxRows) {
    throw new QueryBuildError(`limit exceeds max ${maxRows}`, "LIMIT");
  }
  return Math.floor(n);
}

export function buildSelect(
  input: StructuredQuery,
  allowedTables: Set<string>,
  maxRows: number,
): BuiltQuery {
  const from = assertSafeIdent(input.from, "table");
  if (!allowedTables.has(from)) {
    throw new QueryBuildError(`table not allowed: ${from}`, "ALLOWLIST");
  }

  const tables = new Set<string>([from]);
  for (const j of input.joins ?? []) {
    const t = assertSafeIdent(j.table, "table");
    if (!allowedTables.has(t)) {
      throw new QueryBuildError(`table not allowed: ${t}`, "ALLOWLIST");
    }
    tables.add(t);
  }

  if (!input.columns?.length) {
    throw new QueryBuildError("columns required", "QUERY_BUILD");
  }

  const allowBare = (input.joins?.length ?? 0) === 0;
  const resultColumns = input.columns.map((c) => parseQualified(c, from, allowBare));

  for (const rc of resultColumns) {
    if (!tables.has(rc.table)) {
      throw new QueryBuildError(`column table not in from/joins: ${rc.key}`, "IDENT");
    }
  }

  const selectList = resultColumns
    .map((rc) => {
      const alias = `${rc.table}__${rc.column}`;
      return `${qualify(rc.table, rc.column)} AS ${quoteIdent(alias)}`;
    })
    .join(", ");

  let sql = `SELECT ${selectList} FROM ${quoteIdent(from)}`;
  const params: unknown[] = [];

  for (const j of input.joins ?? []) {
    if (j.type !== "inner" && j.type !== "left") {
      throw new QueryBuildError(`unsupported join type: ${j.type}`, "JOIN");
    }
    const jt = assertSafeIdent(j.table, "table");
    const left = parseQualified(j.on.left, null, false);
    const right = parseQualified(j.on.right, null, false);
    if (!tables.has(left.table) || !tables.has(right.table)) {
      throw new QueryBuildError("join on must reference from/join tables", "JOIN");
    }
    const joinKw = j.type === "inner" ? "INNER JOIN" : "LEFT JOIN";
    sql += ` ${joinKw} ${quoteIdent(jt)} ON ${qualify(left.table, left.column)} = ${qualify(right.table, right.column)}`;
  }

  const where = input.where ?? [];
  if (where.length > 0) {
    const parts: string[] = [];
    for (const w of where) {
      const col = parseQualified(w.column, allowBare ? from : null, allowBare);
      if (!tables.has(col.table)) {
        throw new QueryBuildError(`where column table unknown: ${w.column}`, "IDENT");
      }
      const q = qualify(col.table, col.column);
      if (w.op === "is_null") {
        parts.push(`${q} IS NULL`);
      } else if (w.op === "is_not_null") {
        parts.push(`${q} IS NOT NULL`);
      } else {
        const sqlOp = OP_SQL[w.op];
        if (!sqlOp) {
          throw new QueryBuildError(`unsupported where op: ${w.op}`, "WHERE");
        }
        params.push(w.value);
        parts.push(`${q} ${sqlOp} $${params.length}`);
      }
    }
    sql += ` WHERE ${parts.join(" AND ")}`;
  }

  if (input.order_by?.length) {
    const orderParts = input.order_by.map((o) => {
      const col = parseQualified(o.column, allowBare ? from : null, allowBare);
      if (!tables.has(col.table)) {
        throw new QueryBuildError(`order_by table unknown: ${o.column}`, "IDENT");
      }
      const dir = o.direction === "desc" ? "DESC" : "ASC";
      return `${qualify(col.table, col.column)} ${dir}`;
    });
    sql += ` ORDER BY ${orderParts.join(", ")}`;
  }

  const limit = clampLimit(input.limit, maxRows, 10);
  params.push(limit);
  sql += ` LIMIT $${params.length}`;

  return {
    sql,
    params,
    resultColumns,
    tables: [...tables],
    whereCount: where.length,
    limit,
  };
}
