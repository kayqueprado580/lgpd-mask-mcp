import { createHash } from "node:crypto";
import type { ColumnRule, PiiPolicy } from "./policy.js";
import { getRedactionToken, resolveColumn } from "./policy.js";

export class MaskConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MaskConfigError";
  }
}

export interface MaskOptions {
  policy: PiiPolicy;
  /** Required when any hash strategy runs */
  maskSalt?: string;
}

function digitsOnly(s: string): string {
  return s.replace(/\D/g, "");
}

function maskPartialChars(value: string, keepFirst = 0, keepLast = 0): string {
  if (value.length === 0) return value;
  if (keepFirst + keepLast >= value.length) {
    return "*".repeat(value.length);
  }
  const mid = value.length - keepFirst - keepLast;
  return value.slice(0, keepFirst) + "*".repeat(mid) + (keepLast > 0 ? value.slice(-keepLast) : "");
}

/** Keep non-digit structure; mask digit body keeping last N digits visible. */
function maskPartialDigits(value: string, keepLast = 0): string {
  const digits = digitsOnly(value);
  if (digits.length === 0) return maskPartialChars(value, 0, 0);

  const hiddenCount = Math.max(0, digits.length - keepLast);
  const maskedDigits =
    "*".repeat(hiddenCount) + (keepLast > 0 ? digits.slice(-keepLast) : "");
  let i = 0;
  let out = "";
  for (const ch of value) {
    if (/\d/.test(ch)) {
      out += maskedDigits[i] ?? "*";
      i += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

function maskEmail(value: string, keepFirst = 1): string {
  const at = value.lastIndexOf("@");
  if (at <= 0) {
    return maskPartialChars(value, keepFirst, 0);
  }
  const local = value.slice(0, at);
  const domain = value.slice(at); // includes @
  if (local.length === 0) return `*${domain}`;
  const kf = Math.min(keepFirst, local.length);
  const mid = Math.max(0, local.length - kf);
  return local.slice(0, kf) + "*".repeat(mid) + domain;
}

function applyHash(value: string, salt: string | undefined): string {
  if (!salt) {
    throw new MaskConfigError("MASK_SALT is required when strategy is hash");
  }
  const hex = createHash("sha256").update(`${value}${salt}`, "utf8").digest("hex");
  return `h:${hex.slice(0, 12)}`;
}

export function applyStrategy(
  value: unknown,
  rule: ColumnRule & { strategy: NonNullable<ColumnRule["strategy"]> },
  opts: { redactionToken: string; maskSalt?: string },
): unknown {
  if (value === null || value === undefined) return null;

  const str = typeof value === "string" ? value : String(value);
  const strategy = rule.pii === "free_text" ? "redaction" : rule.strategy;

  switch (strategy) {
    case "redaction":
      return opts.redactionToken;
    case "hash":
      return applyHash(str, opts.maskSalt);
    case "partial": {
      const keepFirst = rule.keep_first ?? 0;
      const keepLast = rule.keep_last ?? 0;
      if (rule.pii === "email") {
        return maskEmail(str, keepFirst > 0 ? keepFirst : 1);
      }
      if (rule.pii === "cpf" || rule.pii === "phone" || rule.pii === "cpf_like" || rule.pii === "phone_like") {
        return maskPartialDigits(str, keepLast);
      }
      // name and generic: character partial
      return maskPartialChars(str, keepFirst, keepLast);
    }
    default:
      return opts.redactionToken;
  }
}

/** Mask a single cell given table + column. */
export function maskCell(
  value: unknown,
  table: string,
  column: string,
  options: MaskOptions,
): unknown {
  const resolved = resolveColumn(options.policy, table, column);
  if (!resolved.pii || !resolved.rule) return value === undefined ? null : value;
  return applyStrategy(value, resolved.rule, {
    redactionToken: getRedactionToken(options.policy),
    maskSalt: options.maskSalt,
  });
}

/** Mask all values in a row for a single-table sample. */
export function maskRow(
  row: Record<string, unknown>,
  table: string,
  options: MaskOptions,
): { masked: Record<string, unknown>; maskedColumns: string[] } {
  const masked: Record<string, unknown> = {};
  const maskedColumns: string[] = [];
  for (const [col, val] of Object.entries(row)) {
    const resolved = resolveColumn(options.policy, table, col);
    if (resolved.pii && resolved.rule) {
      masked[col] = applyStrategy(val, resolved.rule, {
        redactionToken: getRedactionToken(options.policy),
        maskSalt: options.maskSalt,
      });
      maskedColumns.push(col);
    } else {
      masked[col] = val === undefined ? null : val;
    }
  }
  return { masked, maskedColumns };
}
