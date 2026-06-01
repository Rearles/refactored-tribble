---
name: assist-mcp-fallback
description: Call the assist-memory and assist-skill MCP tools through the scripts/mcp-call.mjs wrapper when those tools are not directly callable in the current Claude Code session. Use whenever a memory_* or skill_* tool is needed but unavailable — e.g. a web/remote session that didn't connect the project MCP servers — so the consult-then-capture loops of using-assist-memory and using-assist-skill keep working seamlessly.
---

# Assist MCP Fallback

Reach the local `assist-memory` and `assist-skill` MCP servers from the command line when their tools aren't wired into the session. The wrapper (`scripts/mcp-call.mjs`) performs the MCP handshake, calls one tool, prints the result, and exits — so the servers are usable exactly as if their tools were native.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-01 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## When this applies

The `using-assist-memory` and `using-assist-skill` skills tell you to call tools like `memory_relevant_lessons` or `skill_capture_observation`. Those are **MCP tools** — wired up via `.mcp.json` and connected at session start. In some sessions (notably Claude Code on the web / remote runners) the project MCP servers may not be connected, so the `memory_*` / `skill_*` tools aren't callable.

**Use this skill's wrapper whenever a `memory_*` or `skill_*` tool would be the right call but isn't available.** It is a drop-in fallback: same tool names, same JSON arguments, same returned payload.

> Always prefer the **native MCP tools** when they're callable — they're the primary path. The wrapper is the fallback, not a replacement. If you're unsure whether they're connected, try the native tool first; reach for the wrapper only when it isn't available.

---

## Step 1 — Invoke a tool through the wrapper

From the repo root, run:

```bash
node scripts/mcp-call.mjs <server> <tool> '<jsonArgs>'
```

- `<server>` — `assist-memory` or `assist-skill` (resolved from `.mcp.json`; list them with `node scripts/mcp-call.mjs --servers`).
- `<tool>` — the exact MCP tool name, e.g. `memory_relevant_lessons`, `skill_capture_observation`.
- `<jsonArgs>` — the tool's arguments as a single-quoted JSON object. Omit for no-arg calls; defaults to `{}`.

The command prints the tool's result to stdout (the same text/JSON the native tool returns) and exits `0` on success, `1` on a tool/usage error, `2` when the server name is unknown.

**Translation is mechanical** — a native call maps straight to a wrapper call:

| Native MCP call | Wrapper equivalent |
|---|---|
| `memory_relevant_lessons({ task_description: "open a PR" })` | `node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"open a PR"}'` |
| `memory_record_used({ id: "lsn_…" })` | `node scripts/mcp-call.mjs assist-memory memory_record_used '{"id":"lsn_…"}'` |
| `skill_relevant_observations({ skill_name: "create-pr" })` | `node scripts/mcp-call.mjs assist-skill skill_relevant_observations '{"skill_name":"create-pr"}'` |
| `skill_capture_observation({ … })` | `node scripts/mcp-call.mjs assist-skill skill_capture_observation '{…}'` |

To discover a server's tools when you're unsure of a name:

```bash
node scripts/mcp-call.mjs <server> --list
```

---

## Step 2 — Use the result exactly as you would the native tool

The printed payload is the tool's normal output — lesson lists, observation backlogs, the id of a freshly-captured item, etc. Feed it back into the same workflow the `using-assist-memory` / `using-assist-skill` skills describe:

- Let returned lessons/observations inform your work; don't recite them at the user unless asked.
- When something you read shaped a change, record usage with `memory_record_used` / `skill_record_used` (through the wrapper too).
- Capture new lessons/observations through the wrapper, honoring the same quality bar and dedup-first discipline — search before you capture.

The store is the **same SQLite database** the native tools use (`~/.claude-tools/assist-*/…`), so anything you write through the wrapper is visible to native tools in a future session, and vice versa. Each wrapper call is a fresh, stateless process; persistence lives in the DB, not the process.

---

## Guidelines

- **Native first, wrapper as fallback.** Only reach for the wrapper when the `memory_*` / `skill_*` tools aren't directly callable.
- Run from the repo root (or pass an absolute path to the script); the wrapper resolves servers from `<repo>/.mcp.json`, so it tracks any path changes there automatically.
- Pass arguments as a single JSON object in single quotes so the shell doesn't mangle the JSON. Capture write tools (`*_add_*`, `*_capture_*`) return the new record's id in their output — grep it out if you need it for a follow-up call.
- The wrapper depends only on the servers' built `dist/index.js` (the SessionStart hook builds them). If a call fails with "no response", rebuild the server (`cd mcp-servers/<server> && npm run build`) and retry.
- This does **not** replace fixing the connection: if the native tools should be available, a fresh session that re-reads `.mcp.json` is the real fix. The wrapper just keeps the loops working in the meantime.
