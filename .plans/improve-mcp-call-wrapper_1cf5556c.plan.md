---
title: "Research and implement improvements and optimizations to the scripts/mcp-call.mjs MCP stdio wrapper and the assist-mcp-fallback skill"
type: "feature"
created: "2026-06-01"
status: in-progress
related: []
---

# Improve the mcp-call.mjs wrapper

## Context

`scripts/mcp-call.mjs` is the fallback CLI client for the assist-memory / assist-skill MCP servers (used when their tools aren't session-native). Today it spawns one process per call, waits for the child to exit on stdin EOF (15s fixed timeout), takes args only via `argv`, and prints text content only. This plan researches and ships robustness, ergonomics, and performance improvements, plus a smoke test and doc updates. The `assist-mcp-fallback` skill documents the wrapper and must track new flags. Keep the wrapper **zero-dependency plain Node** (it must work when other things are broken).

## Todos

- [x] Audit `scripts/mcp-call.mjs`: benchmark per-call latency, decide hand-rolled vs SDK, finalize improvement list → `## Notes`
- [x] Refactor read loop to line-buffered incremental parse; resolve on `id:2`, then kill child
- [x] Add args input from file (`@path`) and stdin (`-`) in arg parsing
- [x] Add `--json` flag emitting full result (incl. `structuredContent`)
- [x] Add `--schema <tool>` and enrich `--list` to print `inputSchema`
- [x] Add `--timeout <ms>` flag and `MCP_CALL_TIMEOUT` env override
- [x] Improve error surfacing: include server stderr + MCP error code on failure
- [x] Add `--batch <file.ndjson>` issuing multiple calls over one process
- [x] Create `scripts/mcp-call.test.mjs` smoke test against a temp DB
- [ ] Update `skills/assist-mcp-fallback/{SKILL,SETUP}.md` for new flags; bump version
- [ ] Update `README.md` wrapper entry; run smoke test + manual matrix, confirm green

## Notes

**Research decision (todo 1):** default recommendation is to keep the wrapper hand-rolled and dependency-free rather than adopting `@modelcontextprotocol/sdk`'s `Client`. The fallback must run with plain `node` and no `node_modules` at the repo root, precisely because it exists for degraded sessions. The SDK would add a dependency and a build/install step to a script whose job is to work when things are broken. Validate this in the audit; if adopted instead, that becomes its own plan.

**### Audit findings (todo 1 — done):**
- **Benchmark:** ~0.25–0.30 s per call (5-call sample: .267/.258/.254/.273/.245 s; single .298 s). Node-noop floor ~0.032 s ⇒ ≈0.22 s is server spawn (node + better-sqlite3 + MCP init). Server exits promptly on stdin EOF — the 15 s timeout is a backstop, not the hot path.
- **Decision:** keep it **hand-rolled, zero-dependency** (confirmed). Handshake works, server exits cleanly on EOF, no protocol-version friction observed. Adopting the SDK `Client` would add a dependency/install to a degraded-mode tool — rejected.
- **Payoff sizing:** exit-on-response (todo 2) removes the teardown wait per call; **batch mode (todo 8)** amortizes the ~0.22 s spawn — a 3–6 call consult/capture loop goes from ~1.5 s to ~0.4 s. This is the single biggest win and justifies todo 8's priority.
- **Improvement list finalized** = todos 2–11 as written; no additions. Protocol-version negotiation stays out of scope (no version-dependent requests are sent).

**Latency optimization (todo 2):** the current `on("close")` approach blocks until the child exits on stdin EOF, and falls back to the 15s timeout if a server doesn't exit. Switching to an incremental line buffer that resolves the moment the `id:2` response arrives — then `child.kill()` — removes that dependency and cuts wall-clock time. Must handle JSON lines split across `data` chunks (buffer until `\n`).

**Protocol version:** currently hardcoded `2024-11-05`. Low-risk because no further version-dependent requests are sent; note in audit but don't over-engineer negotiation unless the audit shows breakage.

**Ergonomics rationale:**
- `@file` / stdin args (todo 3) remove shell-escaping pain for large/markdown-heavy capture payloads (already felt this session writing observations via temp files).
- `--json` (todo 4) makes output pipeable to `jq` and preserves `structuredContent` the text-only path drops.
- `--schema` (todo 5) lets a caller construct valid arguments without reading the server's `schemas.ts`.
- `--timeout` (todo 6) for slow/cold starts or debugging.

**Error surfacing (todo 7):** today server stderr is only shown on "no response". Surface stderr + the MCP error code/message on any failure. Keep exit codes: `0` ok · `1` tool/usage/transport error · `2` unknown server.

**Batch mode (todo 8):** committed (user-requested — not optional). Amortizes process startup across many calls (consult-then-capture loops issue several). Design: `--batch <file.ndjson>` (or `-` for stdin) where each line is `{"server","tool","args"}`; spawn each distinct server once, `initialize`, fire each `tools/call` with incrementing ids, collect responses by id, emit one NDJSON result line per input line (preserve input order), then close. Reuses the line-buffered reader from todo 2. A failing call surfaces its error in that line's result and sets a non-zero overall exit, but does not abort the remaining calls.

**Testing (todo 9):** mirror the servers' smoke-test style. Point the servers at a throwaway DB via env (check each server's store for the path env var) so the test never touches `~/.claude-tools`. Cover: `--servers`, `--list`, a read, add→search→delete round-trip, error/exit codes, and each new flag.

**Docs (todos 10–11):** `assist-mcp-fallback` SKILL.md gained these as new capabilities — update the usage section + translation table, bump its version; refresh the README `scripts/` entry.

Lesson consulted: `lsn_2143536113fb` (stdio MCP technique). Backlog for `assist-mcp-fallback`: empty at plan time.
