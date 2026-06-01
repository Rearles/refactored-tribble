#!/usr/bin/env node
// mcp-call — a thin stdio client for this repo's local MCP servers.
//
// Purpose: a fallback path so the assist-memory / assist-skill servers are
// usable even when their tools aren't wired into the current Claude Code
// session. Each invocation spawns the server defined in .mcp.json, performs
// the MCP initialize handshake, calls one tool, prints the result, and exits.
// State lives in the servers' SQLite databases, so a fresh process per call
// is safe — nothing is lost between calls.
//
// Usage:
//   node scripts/mcp-call.mjs <server> <tool> [jsonArgs]
//   node scripts/mcp-call.mjs <server> --list
//   node scripts/mcp-call.mjs --servers
//
// Examples:
//   node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"open a PR"}'
//   node scripts/mcp-call.mjs assist-skill  skill_relevant_observations '{"skill_name":"create-pr"}'
//   node scripts/mcp-call.mjs assist-skill  --list
//
// Exit codes: 0 success · 1 tool/usage/transport error · 2 server-not-found.

import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, "..");
const MCP_JSON = resolve(REPO_ROOT, ".mcp.json");
const DEFAULT_TIMEOUT_MS = 15000;

function die(msg, code = 1) {
  process.stderr.write(`mcp-call: ${msg}\n`);
  process.exit(code);
}

function loadServers() {
  let raw;
  try {
    raw = readFileSync(MCP_JSON, "utf8");
  } catch {
    die(`cannot read ${MCP_JSON}`, 2);
  }
  let cfg;
  try {
    cfg = JSON.parse(raw);
  } catch (e) {
    die(`.mcp.json is not valid JSON: ${e.message}`, 2);
  }
  return cfg.mcpServers ?? {};
}

const argv = process.argv.slice(2);

// Extract a "--flag value" pair from argv, returning the value (or undefined)
// and removing both tokens. Mutates the array so the rest stays positional.
function takeFlagValue(arr, name) {
  const i = arr.indexOf(name);
  if (i === -1) return undefined;
  const val = arr[i + 1];
  arr.splice(i, val === undefined ? 1 : 2);
  return val;
}

const schemaTool = takeFlagValue(argv, "--schema"); // print one tool's inputSchema
const timeoutRaw = takeFlagValue(argv, "--timeout") ?? process.env.MCP_CALL_TIMEOUT;
const TIMEOUT_MS = (() => {
  if (timeoutRaw === undefined) return DEFAULT_TIMEOUT_MS;
  const n = Number(timeoutRaw);
  if (!Number.isFinite(n) || n <= 0) die(`invalid timeout '${timeoutRaw}' (expect ms > 0)`);
  return n;
})();
const jsonOut = argv.includes("--json"); // emit the full result object as JSON
const positional = argv.filter((a) => a !== "--json");
const [serverArg, toolArg, argsArg] = positional;

if (!serverArg || serverArg === "--help" || serverArg === "-h") {
  process.stdout.write(
    "Usage: node scripts/mcp-call.mjs <server> <tool> [jsonArgs|@file|-]\n" +
      "       node scripts/mcp-call.mjs <server> --list\n" +
      "       node scripts/mcp-call.mjs <server> --schema <tool>\n" +
      "       node scripts/mcp-call.mjs --servers\n" +
      "\n" +
      "  args:  inline JSON object  ·  @path read JSON from a file  ·  -  read JSON from stdin\n" +
      "  flags: --json  emit the full result object as JSON (incl. structuredContent)\n" +
      "         --timeout <ms>  override the 15000ms default (or set MCP_CALL_TIMEOUT)\n",
  );
  process.exit(serverArg ? 0 : 1);
}

const servers = loadServers();

if (serverArg === "--servers") {
  process.stdout.write(Object.keys(servers).join("\n") + "\n");
  process.exit(0);
}

const server = servers[serverArg];
if (!server) {
  die(
    `unknown server '${serverArg}'. Known: ${Object.keys(servers).join(", ") || "(none)"}`,
    2,
  );
}
const listOnly = toolArg === "--list";
const wantsList = listOnly || schemaTool !== undefined; // both use tools/list

if (!wantsList && !toolArg) {
  die("missing <tool> (or use --list / --schema <tool>)");
}

let toolArgs = {};
if (!wantsList && argsArg !== undefined) {
  let rawArgs;
  if (argsArg === "-") {
    try {
      rawArgs = readFileSync(0, "utf8"); // read JSON from stdin (fd 0)
    } catch (e) {
      die(`failed to read args from stdin: ${e.message}`);
    }
  } else if (argsArg.startsWith("@")) {
    const p = argsArg.slice(1);
    try {
      rawArgs = readFileSync(p, "utf8"); // read JSON from a file
    } catch (e) {
      die(`failed to read args file '${p}': ${e.message}`);
    }
  } else {
    rawArgs = argsArg; // inline JSON string
  }
  try {
    toolArgs = JSON.parse(rawArgs);
  } catch (e) {
    die(`jsonArgs is not valid JSON: ${e.message}`);
  }
}

// JSON-RPC messages to send, in order. The stdio transport is newline-delimited.
const messages = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "mcp-call", version: "1.0.0" },
    },
  },
  { jsonrpc: "2.0", method: "notifications/initialized" },
  wantsList
    ? { jsonrpc: "2.0", id: 2, method: "tools/list" }
    : { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: toolArg, arguments: toolArgs } },
];

const child = spawn(server.command, server.args ?? [], {
  env: { ...process.env, ...(server.env ?? {}) },
  stdio: ["pipe", "pipe", "pipe"],
});

let stderr = "";
child.stderr.on("data", (d) => (stderr += d));

let resolved = false;
let buf = "";

const timer = setTimeout(() => {
  if (resolved) return;
  child.kill("SIGKILL");
  die(`timed out after ${TIMEOUT_MS}ms waiting for ${serverArg}`);
}, TIMEOUT_MS);

child.on("error", (e) => {
  if (resolved) return;
  clearTimeout(timer);
  die(`failed to launch ${server.command}: ${e.message}`);
});

// Read newline-delimited JSON-RPC incrementally and resolve the moment the
// response with id === 2 arrives — then tear the child down, rather than
// waiting for it to exit on stdin EOF (and never relying on the timeout).
child.stdout.on("data", (chunk) => {
  if (resolved) return;
  buf += chunk;
  let nl;
  while ((nl = buf.indexOf("\n")) !== -1) {
    const line = buf.slice(0, nl).trim();
    buf = buf.slice(nl + 1);
    if (!line) continue;
    let obj;
    try {
      obj = JSON.parse(line);
    } catch {
      continue; // ignore non-JSON log lines
    }
    if (obj && obj.id === 2) {
      resolved = true;
      clearTimeout(timer);
      child.kill();
      finish(obj);
      return;
    }
  }
});

// If the process ends before we ever saw the id === 2 response, that's an error.
child.on("close", () => {
  if (resolved) return;
  clearTimeout(timer);
  die(
    `no response from ${serverArg}.` +
      (stderr.trim() ? `\n--- server stderr ---\n${stderr.trim()}` : ""),
  );
});

// Send all messages, then close stdin so the server sees EOF.
for (const m of messages) child.stdin.write(JSON.stringify(m) + "\n");
child.stdin.end();

function finish(response) {
  if (response.error) {
    const { code, message } = response.error;
    die(
      `server error${code !== undefined ? ` (${code})` : ""}: ` +
        `${message ?? JSON.stringify(response.error)}` +
        (stderr.trim() ? `\n--- server stderr ---\n${stderr.trim()}` : ""),
    );
  }

  const result = response.result ?? {};

  if (schemaTool !== undefined) {
    const tool = (result.tools ?? []).find((t) => t.name === schemaTool);
    if (!tool) die(`tool '${schemaTool}' not found on ${serverArg}`);
    process.stdout.write(JSON.stringify(tool.inputSchema ?? {}, null, 2) + "\n");
    process.exit(0);
  }

  if (jsonOut) {
    // Full result object, preserving structuredContent the text path drops.
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    process.exit(result.isError ? 1 : 0);
  }

  if (listOnly) {
    // Enriched: "name — first line of description" (falls back to bare name).
    const lines = (result.tools ?? []).map((t) => {
      const desc = (t.description ?? "").split("\n")[0].trim();
      return desc ? `${t.name}  —  ${desc}` : t.name;
    });
    process.stdout.write(lines.join("\n") + "\n");
    process.exit(0);
  }

  // tools/call result: prefer the text content blocks; fall back to raw JSON.
  const textParts = (result.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text);
  const out = textParts.length ? textParts.join("\n") : JSON.stringify(result, null, 2);
  process.stdout.write(out + "\n");
  process.exit(result.isError ? 1 : 0);
}
