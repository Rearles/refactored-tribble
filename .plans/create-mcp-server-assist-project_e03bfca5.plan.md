---
title: "Create MCP server: assist-project"
type: feature
created: "2026-06-02"
status: in-progress
related: []
---

# Create MCP server: assist-project

## Context

`assist-memory` stores process lessons (how to do work); `assist-skill` stores skill improvement observations. Neither is the right place for project-specific facts: naming conventions, schema notes, API quirks, "don't use X here because…", or architectural constraints that are true about *this codebase*. `assist-project` completes the trio with a queryable fact store for project-specific knowledge, persisted in a single global SQLite DB partitioned by project name (derived from the git repo root at server startup).

Affected files: `mcp-servers/assist-project/` (new directory — all files are new).

Pattern to follow: `mcp-servers/assist-memory/` — same structure (package.json, tsconfig.json, src/{types,schemas,store,index,smoke-test}.ts, README.md). Read those files before implementing.

## Todos

- [x] Scaffold `mcp-servers/assist-project/package.json` and `tsconfig.json` — copy from assist-memory, rename server name and binary
- [x] Write `src/types.ts` — `ProjectFact`, `NewProjectFact`, `ProjectFactUpdate`, `ScoredProjectFact` interfaces
- [x] Write `src/schemas.ts` — Zod `.strict()` schemas for all 7 tools
- [x] Write `src/store.ts` — `FactStore` class (SQLite + FTS5 + bm25, project-partitioned)
- [x] Write `src/index.ts` — 7 `project_` tools with all four annotations set
- [x] Write `src/smoke-test.ts` — exercises all store methods including pagination
- [x] Write `README.md` — tools, parameters, DB location, project partitioning explanation
- [x] `npm install && npm run build` — zero TypeScript errors
- [x] `npm run smoke-test` — all assertions pass
- [x] Run live protocol test: `echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' | timeout 5 node dist/index.js 2>/dev/null` — confirm tools list is returned
- [~] Commit `mcp-servers/assist-project/`

## Notes

### Architecture decisions

**Project partitioning:** The server derives `projectName = basename(process.cwd())` at startup (the process starts in the repo root). All tool calls implicitly scope to this project. One global DB at `~/.claude-tools/assist-project/facts.db` with a `project` column — mirrors the global-DB pattern of the other two servers, avoids per-project DB files.

**DB path:** `join(homedir(), ".claude-tools", "assist-project", "facts.db")` — same convention as assist-memory (`lessons.db`) and assist-skill (`observations.db`).

**Auto-registration:** session-start.sh already builds all `mcp-servers/*/` and regenerates `.mcp.json`. No manual wiring needed — just ensure `package.json` has `"build": "tsc"` and `"main": "dist/index.js"`.

### src/types.ts

```typescript
export interface ProjectFact {
  id: string;
  project: string;      // repo name, derived from cwd at startup
  scope: string;        // area: "database", "api", "conventions", "architecture", etc.
  key: string;          // short label: "primary_auth_method", "user_table_pk"
  value: string;        // the fact itself
  context: string;      // when does this matter? drives retrieval
  tags: string[];
  created_at: string;   // ISO 8601 UTC
  updated_at: string;   // ISO 8601 UTC
}

export interface NewProjectFact {
  scope: string;
  key: string;
  value: string;
  context: string;
  tags?: string[];
}

export interface ProjectFactUpdate {
  scope?: string;
  key?: string;
  value?: string;
  context?: string;
  tags?: string[];
}

export interface ScoredProjectFact extends ProjectFact {
  score?: number;
}
```

### 7 tool definitions

All tools use the `project_` prefix. The `project` field is always set to `projectName` (the startup-derived value) — it is NOT a user-supplied parameter.

| Tool | Kind | Parameters | Description |
|------|------|------------|-------------|
| `project_add_fact` | write | `scope`, `key`, `value`, `context`, `tags?` | Store a new project fact |
| `project_get_fact` | read | `id` | Fetch one fact by ID |
| `project_list_facts` | read | `scope?`, `tag?`, `limit?` (default 20), `offset?` (default 0) | List facts with optional filter; returns `has_more` and `next_offset` |
| `project_search_facts` | read | `query`, `limit?` (default 10) | FTS5 bm25 search across scope + key + value + context + tags |
| `project_relevant_facts` | read | `context`, `limit?` (default 5) | Find facts relevant to a task context (same as search, separate method for future evolution) |
| `project_update_fact` | write | `id`, `scope?`, `key?`, `value?`, `context?`, `tags?` | Update a fact; tags fully replace if provided |
| `project_delete_fact` | write | `id` | Permanently delete a fact |

### Tool annotations

| Tool | readOnlyHint | destructiveHint | idempotentHint | openWorldHint |
|------|-------------|-----------------|----------------|---------------|
| add_fact | false | false | false | false |
| get_fact | true | false | true | false |
| list_facts | true | false | true | false |
| search_facts | true | false | true | false |
| relevant_facts | true | false | true | false |
| update_fact | false | false | true | false |
| delete_fact | false | true | false | false |

### FTS5 index columns

Index `scope`, `key`, `value`, `context`, `tags` — the same FTS5 + trigger pattern used in assist-memory's `lessons_fts`. Content table = `facts`, content_rowid = `rowid`.

### ID prefix

Use `fct_` prefix (e.g. `fct_a1b2c3d4e5f6`) — consistent with `lsn_` and `obs_` in the other servers.

### Console discipline

Use only `console.error` — never `console.log`. stdout is the JSON-RPC channel; any console.log corrupts it.

### Smoke test structure

Follow the same `header()` + `assert()` helper pattern from `assist-memory/src/smoke-test.ts`. Cover: add, get, list (with scope filter), search, relevant_facts, update, delete, pagination (5 facts, limit=2 pages).

### Using the skill

Once built, the companion skill `using-assist-project` should be created to encode the consult-then-capture loop (call `project_relevant_facts` before starting a task in an unfamiliar codebase, capture new facts when you learn something project-specific). This is a follow-on, not part of this plan.
