#!/usr/bin/env node
/**
 * lgpd-mask-mcp — MCP stdio entry.
 * Logs only on stderr. stdout is reserved for MCP JSON-RPC.
 */
import path from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadDbConfigFromEnv, PostgresDb, resolveAllowedTables } from "./db/index.js";
import { loadPolicyFromFile, type PiiPolicy } from "./policy.js";
import { registerTools } from "./tools/register.js";

const SERVER_NAME = "lgpd-mask-mcp";
const SERVER_VERSION = "0.1.0";

function log(...args: unknown[]): void {
  console.error(`[${SERVER_NAME}]`, ...args);
}

function loadPolicyOrThrow(): PiiPolicy {
  const policyPath =
    process.env.PII_POLICY_PATH ?? path.resolve(process.cwd(), "pii-policy.example.yaml");
  const policy = loadPolicyFromFile(policyPath);
  log(`policy loaded from ${policyPath} (v${policy.version})`);
  return policy;
}

async function main(): Promise<void> {
  const policy = loadPolicyOrThrow();
  const dbConfig = loadDbConfigFromEnv();
  const db = new PostgresDb(dbConfig);
  const maskSalt = process.env.MASK_SALT;
  log(`db allowlist=${dbConfig.allowlistMode} maxRows=${dbConfig.maxRows} timeoutMs=${dbConfig.queryTimeoutMs}`);

  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  registerTools(server, { db, policy, dbConfig, maskSalt });

  server.tool(
    "ping",
    "Health check: policy + DB connectivity.",
    {
      message: z.string().optional().describe("Optional echo payload"),
    },
    async ({ message }) => {
      let dbOk = false;
      let tables: string[] = [];
      let dbError: string | null = null;
      try {
        tables = await resolveAllowedTables(db, policy, dbConfig.allowlistMode);
        dbOk = true;
      } catch (err) {
        dbError = err instanceof Error ? err.message : String(err);
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                ok: true,
                server: SERVER_NAME,
                version: SERVER_VERSION,
                echo: message ?? null,
                policyVersion: policy.version,
                db: { ok: dbOk, allowlistMode: dbConfig.allowlistMode, tables, error: dbError },
                tools: [
                  "ping",
                  "list_tables",
                  "describe_schema",
                  "classify_pii",
                  "sample_safe",
                  "query_masked",
                ],
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
  log(`listening on stdio (v${SERVER_VERSION})`);

  const shutdown = async () => {
    await db.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

main().catch((err: unknown) => {
  log("fatal:", err);
  process.exit(1);
});
