export interface AuditEvent {
  ts: string;
  tool: string;
  tables: string[];
  row_count: number;
  duration_ms: number;
  ok: boolean;
  error_code?: string;
  where_count?: number;
}

/** One JSON line on stderr — never log PII / where values. */
export function audit(event: Omit<AuditEvent, "ts"> & { ts?: string }): void {
  const line: AuditEvent = {
    ts: event.ts ?? new Date().toISOString(),
    tool: event.tool,
    tables: event.tables,
    row_count: event.row_count,
    duration_ms: event.duration_ms,
    ok: event.ok,
    ...(event.error_code ? { error_code: event.error_code } : {}),
    ...(event.where_count !== undefined ? { where_count: event.where_count } : {}),
  };
  console.error(JSON.stringify(line));
}
