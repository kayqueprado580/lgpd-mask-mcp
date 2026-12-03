import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildSelect, QueryBuildError } from "./builder.js";

describe("query builder", () => {
  const allowed = new Set(["customers", "orders"]);

  it("builds simple select with params", () => {
    const built = buildSelect(
      {
        from: "customers",
        columns: ["id", "email"],
        where: [{ column: "id", op: "eq", value: 1 }],
        limit: 5,
      },
      allowed,
      50,
    );
    assert.match(built.sql, /^SELECT /);
    assert.ok(built.sql.includes("FROM \"customers\""));
    assert.ok(built.sql.includes("LIMIT $2"));
    assert.deepEqual(built.params, [1, 5]);
  });

  it("builds join", () => {
    const built = buildSelect(
      {
        from: "customers",
        columns: ["customers.id", "orders.amount_cents"],
        joins: [
          {
            type: "inner",
            table: "orders",
            on: { left: "customers.id", right: "orders.customer_id" },
          },
        ],
        limit: 10,
      },
      allowed,
      50,
    );
    assert.ok(built.sql.includes("INNER JOIN \"orders\""));
    assert.deepEqual(built.tables.sort(), ["customers", "orders"]);
  });

  it("rejects table outside allowlist", () => {
    assert.throws(
      () =>
        buildSelect({ from: "secrets", columns: ["id"], limit: 1 }, allowed, 50),
      (e: unknown) => e instanceof QueryBuildError && e.code === "ALLOWLIST",
    );
  });

  it("rejects limit over max", () => {
    assert.throws(
      () =>
        buildSelect({ from: "customers", columns: ["id"], limit: 99 }, allowed, 50),
      (e: unknown) => e instanceof QueryBuildError && e.code === "LIMIT",
    );
  });

  it("rejects illegal identifier", () => {
    assert.throws(
      () =>
        buildSelect(
          { from: "customers", columns: ["customers.id;drop"], limit: 1 },
          allowed,
          50,
        ),
      Error,
    );
  });
});
