/**
 * Smoke test for FactStore.
 *
 * Runs against a temporary database so it never touches real data.
 * Uses a fixed project name ("smoke-test-project") so all rows are cleanly
 * scoped and don't bleed into any real project's facts. Passing an explicit
 * db path forces local-file mode, so this never talks to Turso.
 *
 * Run with: npm run smoke-test
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FactStore } from "./store.js";

function header(label: string): void {
  console.log(`\n=== ${label} ===`);
}

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    console.error(`✗ ASSERTION FAILED: ${msg}`);
    process.exit(1);
  }
  console.log(`✓ ${msg}`);
}

async function main(): Promise<void> {
  const tmpDir = mkdtempSync(join(tmpdir(), "assist-project-smoke-"));
  const dbPath = join(tmpDir, "facts.db");
  console.log(`Using temp DB at: ${dbPath}`);

  const store = new FactStore(dbPath, "smoke-test-project");

  try {
    header("Add three facts");
    const a = await store.add({
      scope: "database",
      key: "user_table_pk",
      value: "The primary key on the users table is `user_id` (UUID), not `id`.",
      context: "writing queries or migrations touching the users table",
      tags: ["database", "schema"],
    });
    console.log("Added:", a.id, "-", a.key);

    const b = await store.add({
      scope: "api",
      key: "auth_header",
      value: "All API requests must include `X-API-Key: <token>` — Bearer tokens are not accepted.",
      context: "making or testing API requests",
      tags: ["api", "auth"],
    });
    console.log("Added:", b.id, "-", b.key);

    const c = await store.add({
      scope: "conventions",
      key: "no_console_log",
      value: "Never use console.log in MCP server source files — stdout is the JSON-RPC channel and console.log corrupts it.",
      context: "writing or reviewing MCP server code",
      tags: ["mcp", "conventions"],
    });
    console.log("Added:", c.id, "-", c.key);

    header("Get one by id");
    const fetched = await store.get(a.id);
    assert(fetched?.key === a.key, "fetched fact matches inserted");
    assert(fetched?.project === "smoke-test-project", "project scoped correctly");

    header("List all facts");
    const all = await store.list({ limit: 10, offset: 0 });
    assert(all.length === 3, "list returned all three facts");
    assert((await store.count()) === 3, "count returned 3");

    header("List with scope filter");
    const dbFacts = await store.list({ scope: "database", limit: 10, offset: 0 });
    assert(dbFacts.length === 1, "one fact in database scope");
    assert(
      (await store.count({ scope: "database" })) === 1,
      "count with scope=database is 1"
    );

    header("List with tag filter");
    const tagged = await store.list({ tag: "conventions", limit: 10, offset: 0 });
    assert(tagged.length === 1, "one fact tagged 'conventions'");

    header("List with scope + tag filter");
    const both = await store.list({ scope: "api", tag: "auth", limit: 10, offset: 0 });
    assert(both.length === 1, "one fact in api scope with auth tag");

    header("Full-text search");
    const hits = await store.search("user table primary key", 5);
    assert(hits.length > 0, "search for user table returned hits");
    assert(hits[0]!.id === a.id, "top hit is the user_table_pk fact");
    console.log(
      "  top hits:",
      hits.map((h) => `${h.key} (score=${h.score?.toFixed(2)})`).join("; ")
    );

    header("Relevant facts (context-oriented query)");
    const relevant = await store.relevant(
      "writing a migration for the users table",
      3
    );
    assert(relevant.length > 0, "got at least one relevant fact");
    console.log("  matches:", relevant.map((r) => r.key).join("; "));

    header("Update a fact");
    const updated = await store.update(b.id, {
      value: b.value + "\n\nNote: also set Content-Type: application/json.",
      tags: ["api", "auth", "headers"],
    });
    assert(updated !== null, "update returned a fact");
    assert(updated!.tags.includes("headers"), "new tag added");
    assert(updated!.updated_at > b.updated_at, "updated_at advanced");

    header("Pagination — has_more and next_offset");
    await store.add({ scope: "conventions", key: "D", value: "d", context: "d" });
    await store.add({ scope: "conventions", key: "E", value: "e", context: "e" });
    const total5 = await store.count();
    assert(total5 === 5, "count is now 5");
    const page1 = await store.list({ limit: 2, offset: 0 });
    assert(page1.length === 2, "page 1 returns 2 facts");
    const hasMore = total5 > 0 + page1.length;
    assert(hasMore === true, "has_more is true with 5 facts and limit=2");
    const page2 = await store.list({ limit: 2, offset: 2 });
    assert(page2.length === 2, "page 2 returns 2 facts");
    const page3 = await store.list({ limit: 2, offset: 4 });
    assert(page3.length === 1, "page 3 returns 1 remaining fact");

    header("Delete a fact");
    const deleted = await store.delete(c.id);
    assert(deleted === true, "delete returned true");
    assert((await store.get(c.id)) === null, "deleted fact is gone");
    assert((await store.count()) === 4, "count is now 4 (a, b, D, E remain)");

    header("Confirm FTS index stays in sync after delete");
    const postDelete = await store.search("console.log MCP", 5);
    assert(
      postDelete.every((h) => h.id !== c.id),
      "deleted fact does not appear in search results"
    );

    header("Project isolation — second project sees empty store");
    const store2 = new FactStore(dbPath, "other-project");
    assert((await store2.count()) === 0, "other-project sees zero facts");
    store2.close();

    console.log("\n🎉 All smoke tests passed.");
  } finally {
    store.close();
    rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error("Smoke test failed:", error);
  process.exit(1);
});
