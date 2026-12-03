import { readFileSync } from "node:fs";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

export const MaskStrategySchema = z.enum(["partial", "redaction", "hash"]);
export type MaskStrategy = z.infer<typeof MaskStrategySchema>;

export const ColumnRuleSchema = z.object({
  pii: z.string().min(1),
  strategy: MaskStrategySchema.optional(),
  keep_first: z.number().int().nonnegative().optional(),
  keep_last: z.number().int().nonnegative().optional(),
});
export type ColumnRule = z.infer<typeof ColumnRuleSchema>;

const HeuristicPatternSchema = z.object({
  name: z.string(),
  match_column: z.string(),
  strategy: MaskStrategySchema.optional(),
  keep_first: z.number().int().nonnegative().optional(),
  keep_last: z.number().int().nonnegative().optional(),
  pii: z.string().optional(),
});

export const PolicySchema = z.object({
  version: z.number().int().positive(),
  defaults: z
    .object({
      strategy: MaskStrategySchema.default("partial"),
      redaction_token: z.string().default("[REDACTED]"),
    })
    .default({ strategy: "partial", redaction_token: "[REDACTED]" }),
  tables: z
    .record(
      z.object({
        columns: z.record(ColumnRuleSchema),
      }),
    )
    .default({}),
  heuristics: z
    .object({
      enabled: z.boolean().default(true),
      patterns: z.array(HeuristicPatternSchema).default([]),
    })
    .default({ enabled: true, patterns: [] }),
});

export type PiiPolicy = z.infer<typeof PolicySchema>;

export type RuleSource = "yaml" | "heuristic" | "none";

export interface ResolvedColumn {
  pii: boolean;
  piiType?: string;
  strategy?: MaskStrategy;
  keepFirst?: number;
  keepLast?: number;
  source: RuleSource;
  /** Effective rule for masking; undefined if source is none */
  rule?: ColumnRule & { strategy: MaskStrategy };
}

function defaultKeep(pii: string): { keep_first?: number; keep_last?: number } {
  switch (pii) {
    case "name":
      return { keep_first: 1, keep_last: 0 };
    case "cpf":
      return { keep_last: 2 };
    case "phone":
      return { keep_last: 4 };
    default:
      return {};
  }
}

function finalizeRule(
  partial: ColumnRule,
  defaultsStrategy: MaskStrategy,
): ColumnRule & { strategy: MaskStrategy } {
  const pii = partial.pii;
  // free_text always redaction (spec 02)
  if (pii === "free_text") {
    return { ...partial, pii, strategy: "redaction" };
  }
  const strategy = partial.strategy ?? defaultsStrategy;
  const defaults = defaultKeep(pii);
  return {
    pii,
    strategy,
    keep_first: partial.keep_first ?? defaults.keep_first,
    keep_last: partial.keep_last ?? defaults.keep_last,
  };
}

export function loadPolicyFromString(raw: string): PiiPolicy {
  const data = parseYaml(raw);
  return PolicySchema.parse(data);
}

export function loadPolicyFromFile(path: string): PiiPolicy {
  const raw = readFileSync(path, "utf8");
  return loadPolicyFromString(raw);
}

/** Resolve mask rule for table.column — YAML wins over heuristics. */
export function resolveColumn(policy: PiiPolicy, table: string, column: string): ResolvedColumn {
  const yamlCol = policy.tables[table]?.columns?.[column];
  if (yamlCol) {
    const rule = finalizeRule(yamlCol, policy.defaults.strategy);
    return {
      pii: true,
      piiType: rule.pii,
      strategy: rule.strategy,
      keepFirst: rule.keep_first,
      keepLast: rule.keep_last,
      source: "yaml",
      rule,
    };
  }

  if (policy.heuristics.enabled) {
    for (const pattern of policy.heuristics.patterns) {
      const re = compileColumnPattern(pattern.match_column);
      if (!re || !re.test(column)) continue;

      const pii = pattern.pii ?? pattern.name.replace(/_like$/, "") ?? "unknown";
      const rule = finalizeRule(
        {
          pii,
          strategy: pattern.strategy,
          keep_first: pattern.keep_first,
          keep_last: pattern.keep_last,
        },
        policy.defaults.strategy,
      );
      return {
        pii: true,
        piiType: rule.pii,
        strategy: rule.strategy,
        keepFirst: rule.keep_first,
        keepLast: rule.keep_last,
        source: "heuristic",
        rule,
      };
    }
  }

  return { pii: false, source: "none" };
}

export function listPolicyTables(policy: PiiPolicy): string[] {
  return Object.keys(policy.tables);
}

export function getRedactionToken(policy: PiiPolicy): string {
  return policy.defaults.redaction_token;
}

/** Support YAML-style `(?i)foo` — JS RegExp needs the `i` flag instead. */
export function compileColumnPattern(raw: string): RegExp | null {
  try {
    let source = raw;
    let flags = "";
    const inline = /^\(\?([imsu]+)\)/.exec(source);
    if (inline) {
      flags = inline[1] ?? "";
      source = source.slice(inline[0].length);
    }
    return new RegExp(source, flags);
  } catch {
    return null;
  }
}
