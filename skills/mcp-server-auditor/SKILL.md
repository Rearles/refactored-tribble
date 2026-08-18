---
name: mcp-server-auditor
description: Systematically reviews every MCP server in `mcp-servers/` for improvements and optimizations — transport safety, code quality, tool design, schema validation, build health, and documentation — then presents findings one at a time for approval and creates implementation plans for approved changes. Use when the user asks to "audit mcp servers", "review mcp servers", "optimize mcp servers", "audit the mcp suite", "find improvements to mcp servers", "check mcp server quality", or wants a systematic quality review of the MCP server implementations.
---

# MCP Server Auditor

Review every MCP server in `mcp-servers/` against a twelve-point quality checklist, surface findings one improvement at a time for approval, and produce a `create-plan` plan for each server that has approved changes.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context

Query both stores before reading any server files:

```
memory_relevant_lessons({
  task_description: "auditing and improving MCP servers for quality and correctness"
})
```

```
skill_relevant_observations({
  skill_name: "mcp-server-auditor"
})
```

Apply any returned lessons or observations — prior audits may have already captured findings about specific servers. Call `memory_record_used({ id })` and `skill_record_used({ id })` for each that shapes decisions.

If the MCP tools aren't available in this session, route through the fallback:
```bash
node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"auditing MCP servers"}'
node scripts/mcp-call.mjs assist-skill skill_relevant_observations '{"skill_name":"mcp-server-auditor"}'
```

---

## Step 2 — Discover All MCP Servers

1. List every subdirectory under `mcp-servers/` — each is one server.
2. For each server, batch-read these files upfront:
   - `src/index.ts` (required)
   - `src/store.ts` (if present)
   - `src/schemas.ts` (if present)
   - `src/types.ts` (if present)
   - `src/smoke-test.ts` (if present)
   - `package.json` (required)
   - `tsconfig.json` (required)
   - `README.md` (if present)

   After batch-reading, verify that all required files exist. If any required file is missing, flag it as a **critical issue**: "Server `<name>` is missing `<filename>` — skipping this server." Do not attempt to audit incomplete servers.

3. Sort audit order alphabetically.
4. Present the audit plan and wait for confirmation:

```
I'll audit N MCP servers in this order:
  1. assist-memory
  2. assist-skill
  ...

Ready to start? [yes / no]
```

Then ask:
"Audit all N servers, or specific ones? [all / list names]"

- If the user responds `all`, proceed with the full list.
- If the user names specific servers, restrict the audit order to those servers only.

Do not begin auditing until the user confirms.

---

## Step 3 — Audit Each Server

For each server in the confirmed order, re-read the same files listed in Step 2 (for freshness), then evaluate against this twelve-point quality checklist:

| Check | Question to ask |
|-------|----------------|
| **Transport safety** | Does `src/index.ts` use only `console.error` (never `console.log`)? Any `console.log` corrupts the stdio JSON-RPC channel. Quick audit: `grep -r "console\.log" src/` — every hit is a bug. |
| **TypeScript strictness** | Is `tsconfig.json` in strict mode? Are there any `any` types in source files? |
| **Tool naming** | Are all tools named in `snake_case` with a consistent server-specific prefix (e.g. `memory_`, `skill_`)? |
| **Tool annotations** | Does every `registerTool` call include all four annotations: `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`? |
| **Zod schemas** | Are all tool input schemas validated with Zod and using `.strict()`? |
| **MCP SDK usage** | Does the server use the modern `server.registerTool()` API (not the deprecated `server.tool()` or manual handler registration)? |
| **Error handling** | Does the server return proper MCP error types with meaningful messages? Does it handle edge cases (not found, invalid input, DB errors)? |
| **Smoke test** | Does `src/smoke-test.ts` exist? Does it exercise all tools, not just a subset? |
| **Build health** | Does `dist/index.js` exist and appear current? Does `package.json` have correct `type: "module"`, `build` script, and Node 20+ target in tsconfig? |
| **README** | Does `README.md` exist and document: what the server does, all tools with parameters, setup steps, and the DB location (if applicable)? |
| **Live protocol** | Can the server respond to a `tools/list` JSON-RPC call? Run: `echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' \| timeout 5 node dist/index.js 2>/dev/null`. Verify: (1) output is valid JSON, (2) `result.tools` array exists and is non-empty, (3) all expected tool names appear in the array. No output, timeout, or invalid JSON = **server failed the protocol test**. |
| **Redundancy / dead code** | Are there unused imports, unreachable code paths, or tools that duplicate functionality already handled by another tool? |

Produce a prioritized list of findings — most impactful first. Each finding must be:
- **Specific:** names the exact file, function, tool, or line at issue
- **Actionable:** describes a concrete change, not just a complaint
- **Justified:** explains why it matters to correctness, safety, or quality

Discard any finding that is purely stylistic with no functional impact.

---

## Step 4 — Present Findings One at a Time

After completing the audit of a server, present its findings **one per message** in priority order. Use this exact format:

```
Server: <server-name>
Finding N of M for this server

Issue: <what is wrong or suboptimal — be specific>
Why it matters: <impact on correctness, safety, or quality>
Suggested change: <concrete, actionable improvement — quote or show the affected code if helpful>

Approve this change? [yes / no / skip-server]
```

**Wait for the user's response before presenting the next finding.**

- `yes` — mark approved, move to next finding for this server
- `no` — mark rejected, move to next finding for this server
- `skip-server` — discard all remaining findings for this server, move to the next server in the audit order

If a server has zero findings after auditing (it's already excellent), say so and move directly to the next server without prompting.

---

## Step 5 — Create Plans for Approved Changes

After all findings for a server have been presented and responded to:

- If the server had **one or more approved changes**: invoke the `create-plan` skill immediately, before moving to the next server. Consolidate all approved changes for that server into a single plan with the title:
  ```
  Improve MCP server: <server-name>
  ```
  The plan's Context section should summarize which checklist dimensions were flagged. Each todo should correspond to one approved finding.

- If the server had **no approved changes**: skip to the next server silently.

Do this per-server in real time — do not batch all plans at the end.

---

## Step 6 — Audit Summary

After all servers have been reviewed, present a summary:

```
Audit complete.

Servers reviewed:               N
Servers with approved changes:  N
Plans created:
  - .plans/<filename>  (improve MCP server: <name>)
  - ...
Findings rejected or skipped:  N
```

---

## Step 7 — Capture Lessons (using-assist-memory)

If the audit surfaced a **reusable, non-obvious, durable** insight about MCP server quality — a pattern that good servers follow, a recurring anti-pattern, a structural rule — record it via the Lesson Capture Procedure in `using-assist-memory`:

1. `memory_search_lessons({ query: "<3–5 content words from the insight>" })` — search first to dedup
2. Existing overlap → `memory_update_lesson` (preferred)
3. Nothing similar → `memory_add_lesson`

Most audits produce nothing worth saving beyond what's already captured. Silent restraint is correct.

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **mcp-server-auditor itself** surfaced something worth improving — a check the quality checklist missed, friction in the one-at-a-time flow, an edge case not handled. If it clears the `using-assist-skill` bar (actionable, durable, about the skill not the work), record it:

1. `skill_search_observations({ query: "<3–5 words from the idea>" })` — search first to dedup
2. Existing overlap → `skill_update_observation` (preferred)
3. Nothing similar → `skill_capture_observation`

---

## Guidelines

- **One finding per message, always wait.** Never batch findings in a single message — the whole point is deliberate, per-change approval. Do not present finding N+1 until the user has responded to finding N.
- **Transport safety is the highest-priority check.** If `console.log` is found anywhere in `src/`, flag it first — it silently corrupts the stdio JSON-RPC channel and is the most common and hardest-to-debug MCP failure mode.
- **Always run the live protocol test.** `echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' | timeout 5 node dist/index.js 2>/dev/null` catches build and transport issues that static analysis misses. Run it for every server.
- **Create the plan immediately after each server**, not at the end. This keeps plan creation linked to its server while context is fresh.
- **Zero findings is a valid and good outcome.** Do not manufacture findings to look thorough. If a server is already excellent, say so.
- **Findings must be specific and actionable.** "Could be improved" is not a finding. "Tool `memory_add_lesson` in `src/index.ts` is missing `idempotentHint` annotation — add `idempotentHint: false`" is a finding.
- **Prioritize findings within a server by impact.** Present the highest-impact change first; if the user skip-servers after one approval, they got the most valuable change.
- **Don't flag pure style.** A finding that wouldn't change how the server behaves, how reliably it connects, or how safely it handles errors is not worth a plan.
