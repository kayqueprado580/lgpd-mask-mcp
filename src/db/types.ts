export interface ColumnMeta {
  name: string;
  dataType: string;
  isNullable: boolean;
}

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

/** Port for Postgres now; MySQL later (same shape). */
export interface DbClient {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
  listTables(schema?: string): Promise<string[]>;
  describeTable(schema: string, table: string): Promise<ColumnMeta[]>;
  close(): Promise<void>;
}

export type AllowlistMode = "public_all" | "yaml";

export interface DbConfig {
  databaseUrl: string;
  queryTimeoutMs: number;
  maxRows: number;
  allowlistMode: AllowlistMode;
}
