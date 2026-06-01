#!/usr/bin/env node
// mcp-call — a thin stdio client for this repo's local MCP servers.
//
// Purpose: a fallback path so the assist-memory / assist-skill servers are
// usable even when their tools aren't wired into the current Claude Code
// session. Spawns the server(s) defined in .mcp.json, performs the MCP
// initialize handshake, calls the requested tool(s), prints results, exits.
// State lives in the servers' SQLite databases, so a fresh process per call
// is safe — nothing is lost between calls. Single calls resolve the moment
// the response arrives; --batch reuses one process per server.
//
// Usage:
//   node scripts/mcp-call.mjs <server> <tool> [jsonArgs|@file|-]
//   node scripts/mcp-call.mjs <server> --list
//   node scripts/mcp-call.mjs <server> --schema <tool>
//   node scripts/mcp-call.mjs --batch <file.ndjson|->
//   node scripts/mcp-call.mjs --servers
//
// Flags: --json (full result incl. structuredContent) · --timeout <ms>
//        (or MCP_CALL_TIMEOUT env). Args may be inline JSON, @file, or - (stdin).
//
// Examples:
//   node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"open a PR"}'
//   node scripts/mcp-call.mjs assist-skill  skill_capture_observation @obs.json
//   node scripts/mcp-call.mjs assist-skill  --schema skill_set_status
//   node scripts/mcp-call.mjs --batch calls.ndjson   # each line: {"server","tool","args"}
//
// Exit codes: 0 success · 1 tool/usage/transport error (batch: any line failed)
//             · 2 server-not-found / bad .mcp.json.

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
const batchSource = takeFlagValue(argv, "--batch"); // run many calls over one process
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

if (batchSource === undefined && (!serverArg || serverArg === "--help" || serverArg === "-h")) {
  process.stdout.write(
    "Usage: node scripts/mcp-call.mjs <server> <tool> [jsonArgs|@file|-]\n" +
      "       node scripts/mcp-call.mjs <server> --list\n" +
      "       node scripts/mcp-call.mjs <server> --schema <tool>\n" +
      "       node scripts/mcp-call.mjs --batch <file.ndjson|->\n" +
      "       node scripts/mcp-call.mjs --servers\n" +
      "\n" +
      "  args:  inline JSON object  ·  @path read JSON from a file  ·  -  read JSON from stdin\n" +
      "  flags: --json  emit the full result object as JSON (incl. structuredContent)\n" +
      "         --timeout <ms>  override the 15000ms default (or set MCP_CALL_TIMEOUT)\n" +
      '  batch: each line is {"server","tool","args"}; results stream as NDJSON in input order\n',
  );
  process.exit(serverArg ? 0 : 1);
}

const servers = loadServers();

if (batchSource !== undefined) {
  runBatch(batchSource);
} else if (serverArg === "--servers") {
  process.stdout.write(Object.keys(servers).join("\n") + "\n");
  process.exit(0);
} else {
  runSingle();
}

// --- shared transport helpers ----------------------------------------------

function spawnServer(server) {
  return spawn(server.command, server.args ?? [], {
    env: { ...process.env, ...(server.env ?? {}) },
    stdio: ["pipe", "pipe", "pipe"],
  });
}

// Returns a generator function that, fed stdout chunks, yields each complete
// parsed JSON object. Buffers partial lines across chunks; skips non-JSON logs.
function lineReader() {
  let buf = "";
  return function* (chunk) {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf("\n")) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        yield JSON.parse(line);
      } catch {
        // ignore non-JSON log lines
      }
    }
  };
}

function sendInit(child) {
  child.stdin.write(
    JSON.stringify({
      jsonrpc: "2.0",
      id: 0,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "mcp-call", version: "1.0.0" },
      },
    }) + "\n",
  );
  child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
}

// --- single call: spawn the server, run one tool, print the result ---------

function runSingle() {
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

  const request = wantsList
    ? { jsonrpc: "2.0", id: 2, method: "tools/list" }
    : { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: toolArg, arguments: toolArgs } };

  const child = spawnServer(server);
  let stderr = "";
  child.stderr.on("data", (d) => (stderr += d));

  let resolved = false;
  const read = lineReader();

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

  // Resolve the moment the id === 2 response arrives, then tear the child down
  // rather than waiting for it to exit on stdin EOF (timeout is a backstop).
  child.stdout.on("data", (chunk) => {
    if (resolved) return;
    for (const obj of read(chunk)) {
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

  sendInit(child);
  child.stdin.write(JSON.stringify(request) + "\n");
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
}

// --- batch: many calls, amortizing startup over one process per server ------

function runBatch(source) {
  let raw;
  try {
    raw = source === "-" ? readFileSync(0, "utf8") : readFileSync(source, "utf8");
  } catch (e) {
    die(`failed to read batch '${source}': ${e.message}`);
  }
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) process.exit(0);

  const results = new Array(lines.length);
  const byServer = new Map(); // serverName -> [{ index, tool, args }]

  lines.forEach((line, i) => {
    let spec;
    try {
      spec = JSON.parse(line);
    } catch (e) {
      results[i] = { ok: false, error: `invalid JSON: ${e.message}` };
      return;
    }
    const { server, tool, args } = spec ?? {};
    if (!server || !servers[server]) {
      results[i] = { ok: false, error: `unknown server '${server}'` };
      return;
    }
    if (!tool) {
      results[i] = { ok: false, error: "missing 'tool'" };
      return;
    }
    if (!byServer.has(server)) byServer.set(server, []);
    byServer.get(server).push({ index: i, tool, args: args ?? {} });
  });

  const jobs = [...byServer.entries()].map(([name, calls]) =>
    runBatchOnServer(servers[name], calls, TIMEOUT_MS).then((out) => {
      out.forEach((r, k) => {
        results[calls[k].index] = r;
      });
    }),
  );

  Promise.all(jobs).then(() => {
    let anyFail = false;
    for (const r of results) {
      const line = r ?? { ok: false, error: "no result" };
      if (!line.ok) anyFail = true;
      process.stdout.write(JSON.stringify(line) + "\n");
    }
    process.exit(anyFail ? 1 : 0);
  });
}

// Run all `calls` against one server over a single process. Resolves to an
// array of { ok, result } / { ok:false, error } aligned to the input order.
function runBatchOnServer(server, calls, timeoutMs) {
  return new Promise((resolveAll) => {
    const results = new Array(calls.length);
    let pending = calls.length;
    let settled = false;
    const child = spawnServer(server);
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d));
    const read = lineReader();

    function finalize(missingError) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      child.kill();
      for (let i = 0; i < results.length; i++) {
        if (results[i] === undefined) results[i] = { ok: false, error: missingError };
      }
      resolveAll(results);
    }

    const timer = setTimeout(() => {
      const note = stderr.trim() ? ` (stderr: ${stderr.trim()})` : "";
      finalize(`timeout after ${timeoutMs}ms${note}`);
    }, timeoutMs);

    child.on("error", (e) => finalize(`launch failed: ${e.message}`));
    child.on("close", () => finalize("no response (server exited early)"));

    // Responses to our calls carry ids 1..N (initialize is id 0, ignored).
    child.stdout.on("data", (chunk) => {
      if (settled) return;
      for (const obj of read(chunk)) {
        if (!obj || typeof obj.id !== "number" || obj.id < 1 || obj.id > calls.length) continue;
        const idx = obj.id - 1;
        if (results[idx] !== undefined) continue;
        if (obj.error) {
          results[idx] = { ok: false, error: obj.error.message ?? JSON.stringify(obj.error) };
        } else {
          const r = obj.result ?? {};
          if (r.isError) {
            const text = (r.content ?? []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
            results[idx] = { ok: false, error: text || "tool returned isError", result: r };
          } else {
            results[idx] = { ok: true, result: r };
          }
        }
        if (--pending === 0) finalize("no response");
      }
    });

    sendInit(child);
    calls.forEach((c, i) => {
      child.stdin.write(
        JSON.stringify({
          jsonrpc: "2.0",
          id: i + 1,
          method: "tools/call",
          params: { name: c.tool, arguments: c.args },
        }) + "\n",
      );
    });
    child.stdin.end();
  });
}
