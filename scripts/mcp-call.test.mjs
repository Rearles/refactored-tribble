#!/usr/bin/env node
// Smoke test for scripts/mcp-call.mjs.
//
// Exercises the wrapper end-to-end against the real assist-memory /
// assist-skill servers, but with HOME pointed at a throwaway directory so the
// servers' SQLite stores (which default to ~/.claude-tools via os.homedir())
// live in a temp dir and the real stores are never touched.
//
// Run: node scripts/mcp-call.test.mjs   (servers must be built: dist/index.js)

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const WRAPPER = resolve(HERE, "mcp-call.mjs");

const tmpHome = mkdtempSync(join(tmpdir(), "mcp-call-test-"));
const env = { ...process.env, HOME: tmpHome };

let passed = 0;
let failed = 0;

function check(label, cond, extra = "") {
  if (cond) {
    passed++;
    console.log(`  ok   ${label}`);
  } else {
    failed++;
    console.log(`  FAIL ${label}${extra ? ` — ${extra}` : ""}`);
  }
}

// Run the wrapper with the temp HOME; returns { status, stdout, stderr }.
function run(args, input) {
  const r = spawnSync(process.execPath, [WRAPPER, ...args], {
    input,
    env,
    encoding: "utf8",
  });
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

try {
  console.log(`Temp HOME: ${tmpHome}\n`);

  // --- discovery --------------------------------------------------------
  let r = run(["--servers"]);
  check("--servers lists both servers", /assist-memory/.test(r.stdout) && /assist-skill/.test(r.stdout) && r.status === 0);

  r = run(["assist-memory", "--list"]);
  check("--list shows tool with description", /memory_add_lesson\s+—\s+/.test(r.stdout) && r.status === 0);

  r = run(["assist-skill", "--schema", "skill_set_status"]);
  check("--schema prints inputSchema JSON", (() => {
    try { return typeof JSON.parse(r.stdout).properties === "object"; } catch { return false; }
  })());

  // --- write round-trip (inline args) -----------------------------------
  r = run(["assist-memory", "memory_add_lesson", JSON.stringify({
    title: "__wrapper_test__",
    content: "temp lesson from mcp-call smoke test",
    applies_when: "never",
    tags: ["test"],
  })]);
  const id = (r.stdout.match(/lsn_[a-f0-9]+/) || [])[0];
  check("add lesson returns an id", Boolean(id) && r.status === 0, r.stderr);

  r = run(["assist-memory", "memory_search_lessons", JSON.stringify({ query: "__wrapper_test__" })]);
  check("search finds the new lesson", id ? r.stdout.includes(id) : false);

  // --- @file and stdin args ---------------------------------------------
  const argsFile = join(tmpHome, "args.json");
  writeFileSync(argsFile, JSON.stringify({ limit: 1 }));
  r = run(["assist-skill", "skill_list_observations", `@${argsFile}`]);
  check("@file args work", r.status === 0 && /count/.test(r.stdout));

  r = run(["assist-skill", "skill_list_observations", "-"], JSON.stringify({ limit: 1 }));
  check("stdin (-) args work", r.status === 0 && /count/.test(r.stdout));

  // --- --json -----------------------------------------------------------
  r = run(["assist-memory", "memory_search_lessons", JSON.stringify({ query: "__wrapper_test__" }), "--json"]);
  check("--json emits full result with structuredContent", (() => {
    try { const o = JSON.parse(r.stdout); return Array.isArray(o.content) && "structuredContent" in o; } catch { return false; }
  })());

  // --- error / exit codes ----------------------------------------------
  check("unknown tool exits 1", run(["assist-skill", "nope", "{}"]).status === 1);
  check("unknown server exits 2", run(["bogus", "x", "{}"]).status === 2);
  check("invalid --timeout exits 1", run(["assist-memory", "memory_list_lessons", "{}", "--timeout", "abc"]).status === 1);

  // --- batch ------------------------------------------------------------
  const okBatch = [
    JSON.stringify({ server: "assist-memory", tool: "memory_list_lessons", args: { limit: 1 } }),
    JSON.stringify({ server: "assist-skill", tool: "skill_list_observations", args: { limit: 1 } }),
  ].join("\n");
  r = run(["--batch", "-"], okBatch);
  const okLines = r.stdout.trim().split("\n");
  check("batch all-ok: 2 lines, all ok, exit 0", r.status === 0 && okLines.length === 2 && okLines.every((l) => JSON.parse(l).ok === true));

  const mixedBatch = [
    JSON.stringify({ server: "assist-memory", tool: "memory_list_lessons", args: { limit: 1 } }),
    JSON.stringify({ server: "assist-skill", tool: "nope", args: {} }),
    "not json",
  ].join("\n");
  r = run(["--batch", "-"], mixedBatch);
  const mixed = r.stdout.trim().split("\n").map((l) => JSON.parse(l));
  check("batch mixed: order preserved, failures carry .error, exit 1",
    r.status === 1 && mixed.length === 3 && mixed[0].ok === true &&
    mixed[1].ok === false && typeof mixed[1].error === "string" &&
    mixed[2].ok === false && /invalid JSON/.test(mixed[2].error));

  // --- cleanup the round-trip lesson ------------------------------------
  if (id) {
    r = run(["assist-memory", "memory_delete_lesson", JSON.stringify({ id })]);
    check("delete lesson cleans up", r.status === 0 && /[Dd]eleted/.test(r.stdout));
  }
} finally {
  rmSync(tmpHome, { recursive: true, force: true });
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
