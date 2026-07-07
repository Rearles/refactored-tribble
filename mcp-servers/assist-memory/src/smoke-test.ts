/**
 * Smoke test for the LessonStore.
 *
 * Runs end-to-end against a temporary database file in your OS temp dir, so
 * it doesn't touch your real ~/.claude-tools data. Prints a step-by-step
 * trace so you can see each operation work.
 *
 * Run with: npm run smoke-test
 */

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LessonStore } from "./store.js";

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
  const tmpDir = mkdtempSync(join(tmpdir(), "assist-memory-smoke-"));
  const dbPath = join(tmpDir, "lessons.db");
  console.log(`Using temp DB at: ${dbPath}`);

  const store = new LessonStore(dbPath);

  try {
    header("Add three lessons");
    const a = await store.add({
      title: "Batch related file reads",
      content:
        "When a task touches multiple files in the same area of the codebase, read them all in one batch before writing any code. It cuts back-and-forth.",
      applies_when: "starting a task that touches 3+ files in the same area",
      tags: ["task-segmentation", "performance"],
    });
    console.log("Added:", a.id, "-", a.title);

    const b = await store.add({
      title: "Hypothesis-driven debugging",
      content:
        "Before changing code to fix a bug, write down the hypothesis. If you can't state it cleanly, you don't understand the bug yet.",
      applies_when: "debugging a non-obvious failure",
      tags: ["debugging", "discipline"],
    });
    console.log("Added:", b.id, "-", b.title);

    const c = await store.add({
      title: "Plan migration order in refactors",
      content:
        "For multi-file refactors, plan the order of changes before starting. Leaf-first usually avoids broken intermediate states.",
      applies_when: "starting a multi-file refactor",
      tags: ["refactoring", "task-segmentation"],
    });
    console.log("Added:", c.id, "-", c.title);

    header("Get one by id");
    const fetched = await store.get(a.id);
    assert(fetched?.title === a.title, "fetched lesson matches inserted");

    header("List all lessons");
    const all = await store.list({ limit: 10, offset: 0 });
    assert(all.length === 3, "list returned all three lessons");
    assert((await store.count()) === 3, "count returned 3");

    header("List with tag filter");
    const tagged = await store.list({
      tag: "task-segmentation",
      limit: 10,
      offset: 0,
    });
    assert(tagged.length === 2, "two lessons tagged 'task-segmentation'");

    header("Full-text search");
    const hits = await store.search("refactor migration", 5);
    assert(hits.length > 0, "search for 'refactor migration' returned hits");
    assert(
      hits[0]!.id === c.id,
      "top hit for 'refactor migration' is the refactor lesson"
    );
    console.log(
      "  top hits:",
      hits.map((h) => `${h.title} (score=${h.score?.toFixed(2)})`).join("; ")
    );

    header("Relevant lessons (task-oriented query)");
    const relevant = await store.relevant(
      "I'm about to refactor several files in the payments module",
      3
    );
    assert(relevant.length > 0, "got at least one relevant lesson");
    console.log(
      "  matches:",
      relevant.map((r) => r.title).join("; ")
    );

    header("Update a lesson");
    const updated = await store.update(b.id, {
      content: b.content + "\n\nUpdate: also write a failing test first.",
      tags: ["debugging", "discipline", "tdd"],
    });
    assert(updated !== null, "update returned a lesson");
    assert(updated!.tags.includes("tdd"), "new tag added");
    assert(updated!.updated_at > b.updated_at, "updated_at advanced");

    header("Record lesson used");
    const count1 = await store.recordUsed(a.id);
    const count2 = await store.recordUsed(a.id);
    assert(count1 === 1, "first recordUsed -> 1");
    assert(count2 === 2, "second recordUsed -> 2");
    assert((await store.get(a.id))!.times_referenced === 2, "counter persisted");

    header("Pagination — has_more and next_offset");
    await store.add({ title: "D", content: "d", applies_when: "d" });
    await store.add({ title: "E", content: "e", applies_when: "e" });
    const total5 = await store.count();
    assert(total5 === 5, "count is now 5 after adding D and E");
    const page1 = await store.list({ limit: 2, offset: 0 });
    assert(page1.length === 2, "page 1 returns 2 lessons");
    const hasMore = total5 > 0 + page1.length;
    assert(hasMore === true, "has_more is true with 5 lessons and limit=2");
    const page2 = await store.list({ limit: 2, offset: 2 });
    assert(page2.length === 2, "page 2 returns 2 lessons");
    const page3 = await store.list({ limit: 2, offset: 4 });
    assert(page3.length === 1, "page 3 returns 1 remaining lesson");

    header("Delete a lesson");
    const deleted = await store.delete(c.id);
    assert(deleted === true, "delete returned true");
    assert((await store.get(c.id)) === null, "deleted lesson is gone");
    assert((await store.count()) === 4, "count is now 4 (a, b, D, E remain)");

    header("Confirm FTS index stays in sync after delete");
    const postDelete = await store.search("refactor migration", 5);
    assert(
      postDelete.every((h) => h.id !== c.id),
      "deleted lesson does not appear in search results"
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
