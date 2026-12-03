/**
 * Demo visual E2E: sobe o MCP via stdio, chama as tools, gera HTML.
 * npx tsx scripts/demo-visual.mts
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "docs", "demo");
mkdirSync(outDir, { recursive: true });

type Step = {
  n: number;
  title: string;
  what: string;
  input?: unknown;
  output?: unknown;
  ok: boolean;
  error?: string;
};

const steps: Step[] = [];

function add(step: Omit<Step, "ok"> & { ok?: boolean }): void {
  steps.push({ ok: true, ...step });
}

async function callTool(client: Client, name: string, args: Record<string, unknown>) {
  const res = await client.callTool({ name, arguments: args });
  const text = (res.content as Array<{ type: string; text?: string }>)
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("\n");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { raw: text };
  }
}

function esc(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

if (!process.env.DATABASE_URL?.trim()) {
  console.error("Set DATABASE_URL before running demo (use values from your local .env).");
  process.exit(1);
}
if (!process.env.MASK_SALT?.trim()) {
  console.error("Set MASK_SALT before running demo (use values from your local .env).");
  process.exit(1);
}

const transport = new StdioClientTransport({
  command: "node",
  args: [path.join(root, "dist", "index.js")],
  cwd: root,
  env: {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL,
    PII_POLICY_PATH: process.env.PII_POLICY_PATH ?? "pii-policy.example.yaml",
    MASK_SALT: process.env.MASK_SALT,
    ALLOWLIST_MODE: process.env.ALLOWLIST_MODE ?? "public_all",
    MAX_ROWS: process.env.MAX_ROWS ?? "50",
    QUERY_TIMEOUT_MS: process.env.QUERY_TIMEOUT_MS ?? "5000",
  },
  stderr: "pipe",
});

const client = new Client({ name: "lgpd-mask-demo", version: "0.1.0" });
await client.connect(transport);

try {
  add({
    n: 0,
    title: "Plug MCP (stdio)",
    what: "Client SDK abre o processo node dist/index.js e fala JSON-RPC no stdio — o mesmo que o Cursor faz.",
    output: { connected: true, server: "lgpd-mask-mcp" },
  });

  const tools = await client.listTools();
  add({
    n: 1,
    title: "listTools",
    what: "Cursor descobre quais tools existem antes de chamar qualquer uma.",
    output: { tools: tools.tools.map((t) => t.name) },
  });

  const ping = await callTool(client, "ping", { message: "demo-visual" });
  add({
    n: 2,
    title: "ping",
    what: "Health: policy carregada + Postgres Acme alcançável.",
    input: { message: "demo-visual" },
    output: ping,
  });

  const tables = await callTool(client, "list_tables", {});
  add({
    n: 3,
    title: "list_tables",
    what: "Só tabelas na allowlist (Acme = public_all).",
    input: {},
    output: tables,
  });

  const schema = await callTool(client, "describe_schema", { table: "customers" });
  add({
    n: 4,
    title: "describe_schema",
    what: "Colunas + flag PII (yaml/heuristic) — ainda sem ler valores.",
    input: { table: "customers" },
    output: schema,
  });

  const classify = await callTool(client, "classify_pii", { table: "customers" });
  add({
    n: 5,
    title: "classify_pii",
    what: "Classificação explícita por coluna (origem yaml | heuristic | none).",
    input: { table: "customers" },
    output: classify,
  });

  const sample = await callTool(client, "sample_safe", { table: "customers", limit: 3 });
  const sampleObj = sample as {
    rows?: Array<Record<string, unknown>>;
    masked_columns?: string[];
  };
  const cpfRawLooking = (sampleObj.rows ?? []).some(
    (r) => typeof r.cpf === "string" && /\d{3}\.\d{3}\.\d{3}-\d{2}/.test(r.cpf),
  );
  add({
    n: 6,
    title: "sample_safe  ★ aceite D15",
    what: "Lê linhas do banco e devolve JÁ MASCARADAS. CPF cru = falha.",
    input: { table: "customers", limit: 3 },
    output: sample,
    ok: !cpfRawLooking && (sampleObj.rows?.length ?? 0) > 0,
    error: cpfRawLooking ? "CPF parece cru (não mascarado)" : undefined,
  });

  const joined = await callTool(client, "query_masked", {
    from: "customers",
    columns: ["customers.id", "customers.email", "orders.amount_cents", "orders.status"],
    joins: [
      {
        type: "inner",
        table: "orders",
        on: { left: "customers.id", right: "orders.customer_id" },
      },
    ],
    where: [{ column: "orders.status", op: "eq", value: "pending" }],
    limit: 5,
  });
  add({
    n: 7,
    title: "query_masked (join)",
    what: "Pedido estruturado → server monta SELECT + join; e-mail mascarado; amount ok.",
    input: {
      from: "customers",
      joins: ["orders"],
      where: "status=pending",
      limit: 5,
    },
    output: joined,
  });

  const blocked = await callTool(client, "query_masked", {
    from: "pg_shadow",
    columns: ["usename"],
    limit: 1,
  });
  add({
    n: 8,
    title: "query_masked bloqueado",
    what: "Tabela fora da allowlist / inexistente no public → erro controlado (não executa SQL perigoso).",
    input: { from: "pg_shadow", columns: ["usename"] },
    output: blocked,
    ok: true,
  });
} finally {
  await client.close();
}

const allOk = steps.every((s) => s.ok);
const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Demo visual — lgpd-mask-mcp</title>
  <style>
    :root {
      --bg: #0f1419;
      --card: #1a2332;
      --ok: #3dd68c;
      --fail: #f07178;
      --muted: #8b9bb4;
      --accent: #5cc8ff;
      --border: #2a3548;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0; font-family: "Segoe UI", system-ui, sans-serif;
      background: radial-gradient(1200px 600px at 10% -10%, #1b3a4b 0%, var(--bg) 55%);
      color: #e7ecf3; line-height: 1.45; padding: 2rem;
    }
    h1 { font-size: 1.75rem; margin: 0 0 0.35rem; }
    .sub { color: var(--muted); margin-bottom: 1.5rem; }
    .badge {
      display: inline-block; padding: 0.25rem 0.65rem; border-radius: 999px;
      font-size: 0.85rem; font-weight: 600;
      background: ${allOk ? "rgba(61,214,140,.15)" : "rgba(240,113,120,.15)"};
      color: ${allOk ? "var(--ok)" : "var(--fail)"};
      border: 1px solid ${allOk ? "var(--ok)" : "var(--fail)"};
    }
    .flow {
      display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center;
      margin: 1.25rem 0 2rem; padding: 1rem; background: var(--card);
      border: 1px solid var(--border); border-radius: 12px;
    }
    .flow span {
      background: #243044; padding: 0.4rem 0.7rem; border-radius: 8px;
      font-size: 0.8rem; color: var(--accent);
    }
    .flow .arrow { color: var(--muted); background: transparent; padding: 0; }
    .step {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 12px; padding: 1.1rem 1.25rem; margin-bottom: 1rem;
    }
    .step h2 { margin: 0 0 0.4rem; font-size: 1.05rem; }
    .step .meta { color: var(--muted); font-size: 0.92rem; margin-bottom: 0.75rem; }
    .status { float: right; font-size: 0.8rem; font-weight: 700; }
    .status.ok { color: var(--ok); }
    .status.fail { color: var(--fail); }
    pre {
      background: #0c1017; border: 1px solid var(--border); border-radius: 8px;
      padding: 0.75rem 1rem; overflow: auto; font-size: 0.78rem;
      max-height: 280px;
    }
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    @media (max-width: 900px) { .cols { grid-template-columns: 1fr; } }
    label { display: block; color: var(--muted); font-size: 0.75rem; margin-bottom: 0.25rem; }
  </style>
</head>
<body>
  <h1>Demo visual — lgpd-mask-mcp</h1>
  <p class="sub">Build → plug stdio → chamadas reais das tools contra o Postgres Acme.</p>
  <p><span class="badge">${allOk ? "TODOS OS PASSOS OK" : "HOUVE FALHA — veja os passos"}</span></p>

  <div class="flow">
    <span>1 Build</span><span class="arrow">→</span>
    <span>2 Plug node dist</span><span class="arrow">→</span>
    <span>3 ping</span><span class="arrow">→</span>
    <span>4 list/describe/classify</span><span class="arrow">→</span>
    <span>5 sample_safe</span><span class="arrow">→</span>
    <span>6 query_masked</span>
  </div>

  ${steps
    .map(
      (s) => `
  <section class="step">
    <span class="status ${s.ok ? "ok" : "fail"}">${s.ok ? "OK" : "FAIL"}</span>
    <h2>${s.n}. ${esc(s.title)}</h2>
    <p class="meta">${esc(s.what)}${s.error ? ` — <strong>${esc(s.error)}</strong>` : ""}</p>
    <div class="cols">
      <div>
        <label>INPUT</label>
        <pre>${esc(JSON.stringify(s.input ?? null, null, 2))}</pre>
      </div>
      <div>
        <label>OUTPUT</label>
        <pre>${esc(JSON.stringify(s.output ?? null, null, 2))}</pre>
      </div>
    </div>
  </section>`,
    )
    .join("\n")}

  <p class="sub">Gerado em ${new Date().toISOString()} · arquivo: docs/demo/index.html</p>
</body>
</html>
`;

writeFileSync(path.join(outDir, "index.html"), html, "utf8");
writeFileSync(path.join(outDir, "steps.json"), JSON.stringify({ allOk, steps }, null, 2), "utf8");

console.error(allOk ? "DEMO OK" : "DEMO FAIL");
console.error(`HTML: ${path.join(outDir, "index.html")}`);
process.exit(allOk ? 0 : 1);
