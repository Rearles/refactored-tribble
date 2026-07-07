/**
 * Smoke test for the ObservationStore.
 *
 * Runs end-to-end against a temporary database file in your OS temp dir, so
 * it doesn't touch your real ~/.claude-tools data. Passing an explicit db
 * path forces local-file mode, so this never talks to Turso. Prints a
 * step-by-step trace so you can see each operation work.
 *
 * Run with: npm run smoke-test
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ObservationStore } from "./store.js";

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
  const tmpDir = mkdtempSync(join(tmpdir(), "assist-skill-smoke-"));
  const dbPath = join(tmpDir, "observations.db");
  console.log(`Using temp DB at: ${dbPath}`);

  const store = new ObservationStore(dbPath);

  try {
    header("Capture three observations");
    const a = await store.add({
      skill_name: "create-plan",
      kind: "optimization",
      summary: "create-plan re-reads files already in context",
      detail:
        "On a multi-file task, create-plan re-read three files that were already loaded earlier in the session. Skipping reads for files already in context would cut tokens.",
      trigger: "used create-plan on a 12-file refactor",
      tags: ["planning", "token-cost"],
    });
    console.log("Captured:", a.id, "-", a.summary);

    const b = await store.add({
      skill_name: "create-plan",
      kind: "expansion",
      summary: "create-plan could detect oversized plans and suggest split",
      detail:
        "When a plan crosses ~15 todos, create-plan could proactively suggest running split-plan instead of producing one giant plan.",
      trigger: "create-plan emitted an 18-todo plan",
      tags: ["planning"],
    });
    console.log("Captured:", b.id, "-", b.summary);

    const c = await store.add({
      skill_name: "changelog-writer",
      kind: "new_skill",
      summary: "new skill: generate a changelog from merged PRs",
      detail:
        "Idea sparked while using create-pr: a companion skill that drafts a CHANGELOG entry from the PR title + commits.",
      trigger: "wrapped up a feature with create-pr",
      tags: ["release", "docs"],
    });
    console.log("Captured:", c.id, "-", c.summary);

    header("Get one by id");
    const fetched = await store.get(a.id);
    assert(fetched?.summary === a.summary, "fetched observation matches inserted");
    assert(fetched?.status === "open", "new observation defaults to status 'open'");

    header("List all observations");
    const all = await store.list({ limit: 10, offset: 0 });
    assert(all.length === 3, "list returned all three observations");
    assert((await store.count()) === 3, "count returned 3");

    header("List with skill_name filter");
    const planObs = await store.list({
      skill_name: "create-plan",
      limit: 10,
      offset: 0,
    });
    assert(planObs.length === 2, "two observations about create-plan");

    header("List with kind filter");
    const ideas = await store.list({ kind: "new_skill", limit: 10, offset: 0 });
    assert(ideas.length === 1, "one new_skill idea");
    assert(ideas[0]!.id === c.id, "the new_skill idea is the changelog one");

    header("List with tag filter");
    const tagged = await store.list({ tag: "planning", limit: 10, offset: 0 });
    assert(tagged.length === 2, "two observations tagged 'planning'");

    header("Full-text search");
    const hits = await store.search("changelog PR", 5);
    assert(hits.length > 0, "search for 'changelog PR' returned hits");
    assert(hits[0]!.id === c.id, "top hit for 'changelog PR' is the new-skill idea");
    console.log(
      "  top hits:",
      hits.map((h) => `${h.summary} (score=${h.score?.toFixed(2)})`).join("; ")
    );

    header("Relevant observations for a skill (live backlog)");
    const relevant = await store.relevant("create-plan", {
      includeResolved: false,
      limit: 5,
    });
    assert(relevant.length === 2, "two live observations for create-plan");
    console.log("  backlog:", relevant.map((r) => r.summary).join("; "));

    header("Update an observation");
    const updated = await store.update(b.id, {
      detail: b.detail + "\n\nUpdate: threshold should be configurable.",
      tags: ["planning", "ergonomics"],
    });
    assert(updated !== null, "update returned an observation");
    assert(updated!.tags.includes("ergonomics"), "new tag added");
    assert(updated!.updated_at > b.updated_at, "updated_at advanced");

    header("Set status through the lifecycle");
    const planned = await store.setStatus(b.id, "planned");
    assert(planned!.status === "planned", "moved to planned");
    const done = await store.setStatus(b.id, "done", "shipped via split-plan hook");
    assert(done!.status === "done", "moved to done");
    assert(
      done!.detail.includes("shipped via split-plan hook"),
      "status note appended to detail as audit trail"
    );

    header("Relevant backlog excludes resolved by default");
    const backlogAfter = await store.relevant("create-plan", {
      includeResolved: false,
      limit: 5,
    });
    assert(backlogAfter.length === 1, "done observation dropped from live backlog");
    assert(backlogAfter[0]!.id === a.id, "remaining backlog item is the open one");
    const withResolved = await store.relevant("create-plan", {
      includeResolved: true,
      limit: 5,
    });
    assert(withResolved.length === 2, "include_resolved brings the done one back");

    header("Record observation used");
    const count1 = await store.recordUsed(a.id);
    const count2 = await store.recordUsed(a.id);
    assert(count1 === 1, "first recordUsed -> 1");
    assert(count2 === 2, "second recordUsed -> 2");
    assert((await store.get(a.id))!.times_referenced === 2, "counter persisted");

    header("Pagination — has_more and next_offset");
    await store.add({ skill_name: "new-skill", kind: "other", summary: "D", detail: "d", trigger: "d" });
    await store.add({ skill_name: "new-skill", kind: "other", summary: "E", detail: "e", trigger: "e" });
    const total5 = await store.count();
    assert(total5 === 5, "count is now 5");
    const page1 = await store.list({ limit: 2, offset: 0 });
    assert(page1.length === 2, "page 1 returns 2 observations");
    const hasMore = total5 > 0 + page1.length;
    assert(hasMore === true, "has_more is true with 5 observations and limit=2");
    const page2 = await store.list({ limit: 2, offset: 2 });
    assert(page2.length === 2, "page 2 returns 2 observations");
    const page3 = await store.list({ limit: 2, offset: 4 });
    assert(page3.length === 1, "page 3 returns 1 remaining observation");

    header("Delete an observation");
    const deleted = await store.delete(c.id);
    assert(deleted === true, "delete returned true");
    assert((await store.get(c.id)) === null, "deleted observation is gone");
    assert((await store.count()) === 4, "count is now 4 (a, b, D, E remain)");

    header("Confirm FTS index stays in sync after delete");
    const postDelete = await store.search("changelog PR", 5);
    assert(
      postDelete.every((h) => h.id !== c.id),
      "deleted observation does not appear in search results"
    );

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
