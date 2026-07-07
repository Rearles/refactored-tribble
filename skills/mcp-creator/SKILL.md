---
name: mcp-creator
description: Scaffold and fully implement a new MCP server under `mcp-servers/<name>/` following this repo's exact conventions — TypeScript strict, ES modules, registerTool API, Zod .strict() schemas, per-tool annotations, libSQL/FTS5 storage (remote Turso with local SQLite fallback), stdio transport. Conducts a structured three-phase interview to design the data model and tool surface before writing any code, presents a spec-review checkpoint for approval, then generates all files, installs deps, builds, smoke-tests, and registers the server for current and future sessions. Use when the user asks to "create an MCP server", "make a new MCP server", "scaffold an MCP", or wants to add a new server to the mcp-servers/ directory.
---

# MCP Creator

Scaffold a world-class MCP server under `mcp-servers/<name>/` — from structured interview through working, tested TypeScript code — following every convention established by assist-memory and assist-skill.

## Metadata

| Field | Value |
|---|---|
| Version | 2.0 |
| Updated | 2026-07-07 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context

Query assist-memory and the skill backlog before doing anything else:

```
memory_relevant_lessons({
  task_description: "creating a new MCP server named <name>"
})
```

```
skill_relevant_observations({
  skill_name: "mcp-creator"
})
```

Apply any returned lessons or observations. Call `memory_record_used({ id })` and `skill_record_used({ id })` for each that shapes a decision.

If memory tools aren't available in this session, route through the fallback wrapper:
```bash
node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"creating a new MCP server"}'
```

---

## Step 2 — Phase 1 Interview: Domain & Architecture

Ask these five questions in one message. Explain that the answers to questions 3–5 determine whether Phase 2 asks about database tables or API endpoints, so precision matters.

**Ask:**

> **1. Server name:** What is the server's name? Must be `kebab-case`. It becomes the folder `mcp-servers/<name>/`, the `package.json` name, and the `McpServer` name. Examples: `assist-memory`, `context-notes`, `project-index`.
>
> **2. Purpose:** One or two sentences — what problem does this server solve? What does Claude do with it?
>
> **3. Persistence type:** Which best describes the server?
> - **A — Persistent (libSQL):** manages data Claude stores and retrieves (lessons, notes, tasks, bookmarks…) — remote Turso database when `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` are set, local SQLite file fallback otherwise
> - **B — Non-persistent (API wrapper):** wraps an external service with no local database (GitHub, Slack, web search…)
> - **C — Hybrid:** libSQL cache or index over an external data source
>
> **4. Entities (A and C only):** What are the core entities? List each with a one-sentence description. Example: `Lesson` — a reusable coding insight; `Tag` — a label for grouping.
>
> **5. Entity fields (A and C only):** For each entity, list its fields with type, required/optional, and constraints. Example:
> ```
> Lesson:
>   title:       string, required, max 200 chars
>   content:     string (markdown), required, max 10 000 chars
>   applies_when: string, required, max 500 chars — the retrieval trigger
>   tags:        string[], optional, max 20 items
> ```

Wait for answers before moving to Phase 2.

---

## Step 3 — Phase 2 Interview: Tool Surface

Branch on the persistence type from Phase 1.

### Branch A/C — Persistent or Hybrid

Ask these six questions in one message:

> **1. Operations:** Which operations does Claude need? (check all that apply)
> - Add / create a record
> - Get a record by ID
> - List records (with optional filters + pagination)
> - Full-text search across records (FTS5)
> - Relevance query — "what records apply to this task?" (same machinery as search, semantically distinct)
> - Update an existing record
> - Delete a record permanently
> - Track usage (increment a `times_referenced` counter, like `memory_record_used`)
> - Change lifecycle status (e.g., open → planned → done → dismissed, like `skill_set_status`)
>
> **2. List filters:** What fields should `list` support filtering by? Example: by tag, by status, by kind.
>
> **3. FTS fields:** Which fields should be full-text searchable? FTS5 covers all listed fields together in one MATCH query. Example: `title`, `content`, `applies_when`, `tags`.
>
> **4. Tool prefix:** What `snake_case` prefix should all tool names use? Typically derived from the server name. Example: `memory_` for assist-memory, `note_` for a notes server.
>
> **5. ID prefix:** What short string should prefix generated IDs? Example: `lsn_` for lessons, `obs_` for observations, `task_` for tasks.
>
> **6. Lifecycle states (only if "change lifecycle status" was checked):** What are the states and what does each mean? Example: `open | planned | done | dismissed`.

### Branch B — Non-Persistent (API wrapper)

Ask these four questions in one message:

> **1. Tools:** List each tool the server should expose with:
> - Tool name (using the chosen prefix)
> - One-sentence description of what it does
> - Input parameters (name, type, required/optional, description)
> - What it returns
>
> **2. Tool prefix:** What `snake_case` prefix should all tool names use?
>
> **3. External service:** What API or service does this wrap? Is authentication needed (API key, OAuth, other)? How should credentials be handled — environment variable, config file, or something else?
>
> **4. Errors:** What should Claude see when the external API fails, times out, or rate-limits?

Wait for answers before moving to Phase 3.

---

## Step 4 — Phase 3 Interview: Quality & Integration

Ask these four questions in one message:

> **1. Extra dependencies:** Beyond the standard set (`@modelcontextprotocol/sdk`, `@libsql/client` if persistent, `zod`, `tsx`, `typescript`, `@types/node`), are any additional npm packages needed?
>
> **2. Companion skill:** Should a `using-<name>` skill be scaffolded? This encodes the consult-then-capture loop for the new server — mirroring how `using-assist-memory` works for lessons. Recommended if Claude will use this server frequently across many tasks.
>
> **3. World-class bar:** What are the 2–3 things this specific server must do exceptionally well — the things that make it noticeably better than a generic implementation? Example: "relevance ranking must tightly match the task description" or "search must tolerate partial tag matches."
>
> **4. Smoke-test coverage:** What happy-path scenarios should the smoke-test exercise? List the operations you want verified end-to-end. Example: "add 3 records, search for one by keyword, update a field, confirm FTS reflects the change, delete one, confirm it's gone from search."

Wait for answers.

---

## Step 5 — Spec Review Checkpoint

Before writing a single file, synthesize all interview answers into a complete spec. Present it in this exact format and **wait for explicit approval**:

```
## Spec Review — <server name>

**Server folder:** mcp-servers/<name>/
**Type:** Persistent | Non-persistent | Hybrid
**McpServer name:** <name>-mcp-server
**Storage (if persistent):** libSQL — remote Turso via TURSO_* env vars, local fallback ~/.claude-tools/<name>/<entity-plural>.db
**Table names:** <entity-plural>, <entity-plural>_fts — must not collide with tables owned by other servers (all servers share one Turso database)

### Entities
<For each entity:>
  <EntityName> (id prefix: <prefix>_)
    - field: type, required/optional, constraint

### Tools
| Tool name | Operation | readOnly | destructive | idempotent | openWorld |
|-----------|-----------|----------|-------------|------------|-----------|
| ...       | ...       | ...      | ...         | ...        | ...       |

### FTS5 search fields (if applicable)
<comma-separated list, or "n/a">

### Lifecycle states (if applicable)
<state | meaning, or "n/a">

### Extra npm deps
<list, or "none beyond standard set">

### Companion skill
Yes — skills/using-<name>/  |  No

### World-class requirements
1. <requirement>
2. <requirement>

Proceed? [yes / adjust]
```

On **adjust**: take the user's changes, update the spec, re-present. Repeat until **yes**. Only proceed after an explicit **yes**.

---

## Step 6 — Validate Name & Check Collision

1. Confirm `<name>` is `kebab-case` (lowercase, hyphens only, no leading/trailing hyphens). If not, normalize and confirm with the user.
2. Check that `mcp-servers/<name>/` does not already exist. If it does, stop and ask whether to edit the existing server instead of overwriting it.

---

## Step 7 — Generate All Files

Create `mcp-servers/<name>/src/` and write every file. Generate in dependency order: `types.ts` → `schemas.ts` → `store.ts` (persistent only) → `smoke-test.ts` (persistent only) → `index.ts` → `package.json` → `tsconfig.json` → `README.md` → `SETUP.md`.

### tsconfig.json — identical for every server

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "allowSyntheticDefaultImports": true,
    "resolveJsonModule": true,
    "noImplicitAny": true,
    "noImplicitReturns": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### package.json

```json
{
  "name": "<name>-mcp-server",
  "version": "0.1.0",
  "description": "<one sentence from the spec>",
  "type": "module",
  "main": "dist/index.js",
  "bin": { "<name>-mcp-server": "dist/index.js" },
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "tsx watch src/index.ts",
    "smoke-test": "tsx src/smoke-test.ts",
    "clean": "rm -rf dist"
  },
  "engines": { "node": ">=20" },
  "dependencies": {
    "@libsql/client": "^0.17.4",
    "@modelcontextprotocol/sdk": "^1.6.1",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/node": "^22.10.0",
    "tsx": "^4.19.2",
    "typescript": "^5.7.2"
  }
}
```

Omit `@libsql/client` for non-persistent servers. Add extra deps after the standard ones. Remove `smoke-test` from scripts for non-persistent servers.

### src/types.ts

For each entity, define four interfaces. No `any`, no classes, `string` for ISO dates:

```typescript
export interface X {
  id: string;
  // all fields with types and inline comments for non-obvious ones
  created_at: string; // ISO 8601 UTC
  updated_at: string; // ISO 8601 UTC
  times_referenced: number; // omit if record_used not in scope
}

/** Shape for creating a new X — id, timestamps, and counters are generated. */
export interface NewX {
  // all fields except: id, created_at, updated_at, times_referenced
}

/** Partial update — any field present overwrites; tags fully replace if provided. */
export interface XUpdate {
  // all non-id fields as optional
}

/** Result of a search/relevance query — includes the FTS5 bm25 score. */
export interface ScoredX extends X {
  score?: number; // omit if no FTS search
}
```

For non-persistent servers: define request and response interfaces for each tool instead.

### src/schemas.ts

One Zod schema per tool with `.strict()`. Patterns:

```typescript
import { z } from "zod";

// Free-form tag (if entity has tags)
const TagSchema = z.string().min(1).max(50).describe("Free-form tag, lowercased automatically");

// Standard add schema
export const AddXSchema = z.object({
  field1: z.string().min(1).max(200).describe("Short label…"),
  content: z.string().min(1).max(10_000).describe("…"),
  tags: z.array(TagSchema).max(20).default([]).describe("Optional tags"),
}).strict();

// Standard get, delete, record_used schemas — single id field
export const GetXSchema = z.object({
  id: z.string().min(1).describe("The record id, e.g. '<prefix>_a1b2c3d4'"),
}).strict();

// List schema with filters and pagination
export const ListXSchema = z.object({
  tag: z.string().min(1).optional().describe("Filter to records containing this tag"),
  status: z.enum(["open", "planned", "done", "dismissed"]).optional(), // if lifecycle
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
}).strict();

// Search and relevance schemas
export const SearchXSchema = z.object({
  query: z.string().min(1).max(500).describe("Search terms, matched via SQLite FTS5"),
  limit: z.number().int().min(1).max(50).default(10),
}).strict();

// UpdateShape + UpdateSchema split — REQUIRED for cross-field "at least one field" refinements.
// Why the split: the MCP SDK's inputSchema expects a ZodRawShape (.shape property).
// A .refine() produces ZodEffects, which has no .shape. So pass the raw shape to the SDK
// and enforce the cross-field check manually in the handler — same pattern as assist-memory's
// UpdateLessonShape.
export const UpdateXShape = {
  id: z.string().min(1).describe("The record id to update"),
  field1: z.string().min(1).max(200).optional(),
  content: z.string().min(1).max(10_000).optional(),
  tags: z.array(TagSchema).max(20).optional().describe("If provided, REPLACES existing tags"),
};
export const UpdateXSchema = z.object(UpdateXShape).strict().refine(
  (d) => d.field1 !== undefined || d.content !== undefined || d.tags !== undefined,
  { message: "Provide at least one field to update besides 'id'" }
);

// Lifecycle status (if applicable)
export const SetStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["open", "planned", "done", "dismissed"]),
  note: z.string().max(500).optional().describe("One-line audit note, e.g. 'shipped in commit abc123'"),
}).strict();
```

### src/store.ts (persistent only)

Include all of these patterns — they are non-negotiable for correctness and consistency. The store is **async throughout** (`@libsql/client` returns promises); a `ready` promise gates every method on schema creation, and the backend is resolved at construction time: remote Turso when `TURSO_DATABASE_URL` is set and no explicit `dbPath` was passed, local file otherwise.

```typescript
import { createClient, type Client, type Row } from "@libsql/client";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import type { X, NewX, XUpdate, ScoredX } from "./types.js";

/** Default local DB location — only used when TURSO_DATABASE_URL is unset. */
export function defaultDbPath(): string {
  return join(homedir(), ".claude-tools", "<name>", "<entity-plural>.db");
}

function generateId(): string {
  return "<prefix>_" + randomBytes(6).toString("hex");
}

// If the entity has tags:
function normalizeTags(tags: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of tags) {
    const norm = t.trim().toLowerCase();
    if (norm && !seen.has(norm)) { seen.add(norm); out.push(norm); }
  }
  return out;
}

// Column narrowing helpers — libSQL rows are loosely typed (Row), so fail
// loudly on schema drift instead of silently passing bad shapes around.
function getString(row: Row, col: string): string {
  const v = row[col];
  if (typeof v !== "string") {
    throw new Error(`Expected string in column '${col}', got ${typeof v}`);
  }
  return v;
}
function getNumber(row: Row, col: string): number {
  const v = row[col];
  if (typeof v === "bigint") return Number(v); // integers may arrive as bigint
  if (typeof v !== "number") {
    throw new Error(`Expected number in column '${col}', got ${typeof v}`);
  }
  return v;
}

function rowToX(row: Row): X {
  return {
    id: getString(row, "id"),
    // ... one getString/getNumber per column ...
    tags: JSON.parse(getString(row, "tags")) as string[],
    created_at: getString(row, "created_at"),
    updated_at: getString(row, "updated_at"),
    times_referenced: getNumber(row, "times_referenced"),
  };
}
function rowToScoredX(row: Row): ScoredX {
  return { ...rowToX(row), score: getNumber(row, "score") };
}

// If FTS5 is in scope — REQUIRED to prevent runtime errors from user input:
function buildFtsQuery(input: string): string {
  const tokens = input
    .split(/\s+/)
    .map(t => t.replace(/["']/g, ""))
    .filter(t => t.length > 0);
  if (tokens.length === 0) return '""';
  return tokens.map(t => `"${t}"`).join(" OR ");
}

export class XStore {
  private readonly db: Client;
  /** Resolves once the schema is in place; every method awaits it. */
  private readonly ready: Promise<void>;

  /**
   * With no arguments, connects to Turso when TURSO_DATABASE_URL is set and
   * falls back to the default local file otherwise. Passing an explicit
   * `dbPath` always uses that local file (used by the smoke test).
   */
  constructor(dbPath?: string) {
    const remoteUrl = process.env.TURSO_DATABASE_URL;
    if (dbPath === undefined && remoteUrl) {
      this.db = createClient({
        url: remoteUrl,
        authToken: process.env.TURSO_AUTH_TOKEN,
      });
      this.ready = this.initSchema();
    } else {
      const path = dbPath ?? defaultDbPath();
      mkdirSync(dirname(path), { recursive: true });
      this.db = createClient({ url: "file:" + path });
      this.ready = this.initLocalPragmas().then(() => this.initSchema());
    }
  }

  /** WAL only applies to local files; Turso manages journaling itself. */
  private async initLocalPragmas(): Promise<void> {
    await this.db.execute("PRAGMA journal_mode = WAL");
    await this.db.execute("PRAGMA foreign_keys = ON");
  }

  private async initSchema(): Promise<void> {
    await this.db.executeMultiple(`
      CREATE TABLE IF NOT EXISTS xs (
        id               TEXT PRIMARY KEY,
        -- entity fields
        tags             TEXT NOT NULL DEFAULT '[]',
        created_at       TEXT NOT NULL,
        updated_at       TEXT NOT NULL,
        times_referenced INTEGER NOT NULL DEFAULT 0
      );

      CREATE VIRTUAL TABLE IF NOT EXISTS xs_fts USING fts5(
        field1, field2, tags,        -- all searchable fields
        content='xs',
        content_rowid='rowid'
      );

      CREATE TRIGGER IF NOT EXISTS xs_ai AFTER INSERT ON xs BEGIN
        INSERT INTO xs_fts(rowid, field1, field2, tags)
        VALUES (new.rowid, new.field1, new.field2, new.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS xs_ad AFTER DELETE ON xs BEGIN
        INSERT INTO xs_fts(xs_fts, rowid, field1, field2, tags)
        VALUES ('delete', old.rowid, old.field1, old.field2, old.tags);
      END;
      CREATE TRIGGER IF NOT EXISTS xs_au AFTER UPDATE ON xs BEGIN
        INSERT INTO xs_fts(xs_fts, rowid, field1, field2, tags)
        VALUES ('delete', old.rowid, old.field1, old.field2, old.tags);
        INSERT INTO xs_fts(rowid, field1, field2, tags)
        VALUES (new.rowid, new.field1, new.field2, new.tags);
      END;
    `);
  }

  // Every public method starts with `await this.ready;` then uses
  // this.db.execute({ sql, args }). Writes return result.rowsAffected;
  // reads map result.rows through rowToX / rowToScoredX.
  async add(input: NewX): Promise<X> { /* ... */ }
  async get(id: string): Promise<X | null> { /* ... */ }
  async list(opts: { tag?: string; limit: number; offset: number }): Promise<X[]> { /* ... */ }
  async count(opts?: { tag?: string }): Promise<number> { /* ... */ }
  async search(query: string, limit: number): Promise<ScoredX[]> {
    await this.ready;
    const ftsQuery = buildFtsQuery(query); // never skip this
    // ... bm25 ORDER BY score query
  }
  async relevant(context: string, limit: number): Promise<ScoredX[]> {
    return this.search(context, limit); // same machinery, separate method for API stability
  }
  async update(id: string, patch: XUpdate): Promise<X | null> { /* ... */ }
  async setStatus(id: string, status: string, note?: string): Promise<X | null> { /* lifecycle only */ }
  async delete(id: string): Promise<boolean> { /* result.rowsAffected > 0 */ }
  async recordUsed(id: string): Promise<number | null> { /* RETURNING times_referenced */ }
  close(): void { this.db.close(); }
}
```

**Table naming:** all servers in this repo share one Turso database in remote mode, so the table names (`xs`, `xs_fts`) must be unique across `mcp-servers/` — check the other servers' `initSchema()` before settling on names (`lessons`, `facts`, and `observations` are taken).

**Multi-entity servers:** Add one Store class per entity, or one Store class that manages all tables. Foreign key relationships go in `initSchema()` as `REFERENCES other_table(id) ON DELETE CASCADE`.

### src/index.ts

```typescript
#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { /* schemas */ } from "./schemas.js";
import { XStore } from "./store.js"; // omit for non-persistent
import type { X, ScoredX } from "./types.js";

const store = new XStore(); // omit for non-persistent

const server = new McpServer({
  name: "<name>-mcp-server",
  version: "0.1.0",
});

// Helpers — include all three in every server
function textResult(text: string): { content: { type: "text"; text: string }[] } {
  return { content: [{ type: "text", text }] };
}
function jsonResult<T>(data: T): {
  content: { type: "text"; text: string }[];
  structuredContent: { data: T };
} {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: { data },
  };
}
function formatXMarkdown(x: X | ScoredX): string {
  // produce a markdown block with all human-readable fields
  // include score if present: x has "score" in x && typeof x.score === "number"
}

// One server.registerTool() block per tool:
server.registerTool(
  "<prefix>_add_<entity>",
  {
    title: "Add <Entity>",
    description: `<One-sentence summary.>

Args:
  - field1 (string): <description> (<constraints>)
  - field2 (string, optional): <description>
  - tags (string[], optional): Free-form tags, lowercased automatically

Returns:
  The created <entity> as JSON with generated id and timestamps.

Example trigger: "<A concrete sentence describing when Claude would call this.">`,
    inputSchema: AddXSchema.shape,
    annotations: {
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false,
    },
  },
  async (input) => {
    const record = await store.add(input); // store methods are async — always await
    return jsonResult(record);
  }
);

// ... remaining tools ...

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("<name> MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal server error:", error);
  store.close(); // omit for non-persistent
  process.exit(1);
});
```

**Annotation rules — apply these exactly:**

| Operation | readOnlyHint | destructiveHint | idempotentHint | openWorldHint |
|-----------|-------------|----------------|----------------|---------------|
| add / create | false | false | false | false |
| get by id | true | false | true | false |
| list | true | false | true | false |
| search / relevant | true | false | true | false |
| update | false | false | false | false |
| delete | false | **true** | true | false |
| record_used | false | false | false | false |
| set_status | false | false | false | false |

**Tool description quality bar** — every tool description must include all four:
1. One-sentence summary of what it does
2. Per-argument docs: name, type, constraint, meaning
3. Return value description
4. Example trigger sentence — a realistic scenario where Claude would call this

### src/smoke-test.ts (persistent only)

```typescript
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { XStore } from "./store.js";

function header(label: string): void { console.log(`\n=== ${label} ===`); }
function assert(cond: unknown, msg: string): void {
  if (!cond) { console.error(`✗ ASSERTION FAILED: ${msg}`); process.exit(1); }
  console.log(`✓ ${msg}`);
}

async function main(): Promise<void> {
  const tmpDir = mkdtempSync(join(tmpdir(), "<name>-smoke-"));
  const dbPath = join(tmpDir, "<entity>.db");
  console.log(`Using temp DB at: ${dbPath}`);
  // Passing an explicit dbPath forces local-file mode — the smoke test must
  // never talk to Turso, even when TURSO_* env vars are set in the session.
  const store = new XStore(dbPath);

  try {
    // Exercise every operation from the user's smoke-test coverage list.
    // Each section should header(), add meaningful console.log output, and
    // assert postconditions. Await every store call.
    // ...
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
```

### README.md

Must include:
1. One-paragraph description of what the server does and when Claude uses it
2. **Tools** — a table `| Tool | Purpose |` for every registered tool
3. **Data** — remote mode (shared Turso database via `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`, never commit the token) and the local fallback file (`~/.claude-tools/<name>/`)
4. **Development** — `npm install && npm run build && npm run smoke-test`
5. **Setup** — link to SETUP.md for registration instructions

### SETUP.md

Must cover all four sections:

**1. Claude Code (automatic):** The `session-start.sh` hook auto-builds every server in `mcp-servers/` and regenerates `.mcp.json` on every session start. No manual config needed — drop a server in the directory and it's registered on the next session. `enableAllProjectMcpServers: true` in `.claude/settings.json` grants approval repo-wide.

**2. Claude Desktop (manual):** Exact JSON entry for `claude_desktop_config.json` with the absolute path to `dist/index.js`, platform-specific config file locations, and "restart Claude Desktop" instruction.

**3. Verification:** Ask Claude to list available tools; confirm `<prefix>_*` tools appear in the list. For Claude Code, check that the tool names appear in a new session's available tool set.

**4. Troubleshooting:** What to check when the server doesn't appear:
- Does `mcp-servers/<name>/dist/index.js` exist? If not, run `npm run build` in the server directory.
- Is the server in `.mcp.json`? If not, run `bash .claude/scripts/session-start.sh` to regenerate.
- Does the server crash on startup? Run `echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' | node dist/index.js 2>&1` and read the output.
- Is there a `console.log` anywhere in `src/`? It corrupts the JSON-RPC stream — replace with `console.error`.
- Tools work but nothing persists across sessions? In remote (Turso) mode, verify `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set in the environment the server was launched from; a 403 "Host not in allowlist" error means the network egress policy needs `*.turso.io` added. Without the variables the server writes to the local file, which dies with the container in ephemeral remote sessions.
- For Claude Desktop: after editing the config JSON, restart the app completely (not just reload).

---

## Step 8 — Install & Build

From `mcp-servers/<name>/`:

```bash
npm install
npm run build
```

**If the build fails — autonomous repair protocol:**

1. Read the full TypeScript error output carefully. Identify the root cause (type mismatch, missing import, wrong generic, unused variable, etc.).
2. Fix the specific error following all conventions: no `any`, no `@ts-ignore`, no `as unknown as X` casts. Fix types properly.
3. Retry `npm run build` once.
4. If the second attempt also fails: **stop and report to the user**:
   - The original error (verbatim)
   - What fix was attempted and why
   - Why the fix didn't resolve it
   - One or two specific paths forward with tradeoffs
   Do not attempt a third repair cycle without user input.

---

## Step 9 — Smoke-Test the Store Layer (persistent only)

```bash
npm run smoke-test
```

The smoke-test runs against a temp DB in the OS temp dir (explicit path = local-file mode, so it never touches Turso) and cleans up after itself. If it fails, diagnose the Store layer directly (schema, CRUD methods, FTS triggers) and fix it. Apply the same repair discipline as Step 8 — one autonomous attempt, then explain fully if still failing.

Skip this step entirely for non-persistent servers.

---

## Step 10 — Live Protocol Smoke-Test

Verify the built server speaks valid JSON-RPC:

```bash
echo '{"jsonrpc":"2.0","method":"tools/list","id":1}' | timeout 5 node dist/index.js 2>/dev/null
```

Parse the response and check:
1. Output is valid JSON with a `result.tools` array.
2. Every tool name from the spec appears in the array.
3. The server exits cleanly after the request (no hanging).

**If the server fails to respond, diagnose by symptom:**

| Symptom | Likely cause | Diagnostic |
|---------|-------------|------------|
| No output / timeout | Crash on startup | Run `node dist/index.js 2>&1 < /dev/null` and read stderr |
| Hanging (no exit) | Blocking call in `main()` before `server.connect()` | Inspect the startup path for synchronous I/O or pending promises |
| Garbled / partial JSON | `console.log` in server code | `grep -r "console\.log" src/` — replace every hit with `console.error` |
| `result.tools` missing expected tool | Tool registration failed silently | Verify each `server.registerTool()` call compiles and the schema is valid |

Work collaboratively with the user to resolve any failures before declaring the server complete. Do not mark the server done if the live protocol test fails.

---

## Step 11 — Register in Current Session

Regenerate `.mcp.json` and re-run skill symlinking so the new server is available immediately without a session restart:

```bash
bash .claude/scripts/session-start.sh
```

The script will skip the already-built server and update `.mcp.json`. Confirm to the user:

> "The server is now registered in `.mcp.json`. In future sessions, it will be auto-built and auto-registered by the session-start hook — no manual config needed. The `using-<name>` skill (if scaffolded) has also been auto-symlinked into `~/.claude/skills/`."

---

## Step 12 — Scaffold Companion Skill (if opted in)

If the user said yes in Phase 3, scaffold `skills/using-<name>/` using the `skill-creator` skill. The companion skill must:

1. Mirror the structure of `using-assist-memory` — a Part 1 (Consult before acting) and Part 2 (Capture after acting) with the consult-then-capture loop diagram
2. Use the correct tool names (with the chosen prefix) in all code examples and the Tool Reference table
3. Include the quality bar (reusable, non-obvious, durable) and dedup discipline
4. Include the `assist-mcp-fallback` workaround note for remote sessions
5. Reference the correct entity name, ID prefix, and capture fields in examples

The companion skill is immediately active — the session-start.sh auto-symlinks all skills in `skills/` into `~/.claude/skills/`.

---

## Step 13 — Commit

Stage and commit all new files:

```bash
git add mcp-servers/<name>/
git add skills/using-<name>/   # if companion skill was scaffolded
git add .mcp.json
git commit -m "Add <name> MCP server"
```

---

## Step 14 — Capture Lessons

If creating this server surfaced a **reusable, non-obvious, durable** insight about MCP server design — a gotcha, a pattern, an architectural lesson that would help on future server builds — record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`).

Most server creations produce nothing new. Silent restraint is correct and expected.

---

## Step 15 — Capture Skill Observations

Separately from any lesson about the work, ask whether **mcp-creator itself** surfaced something worth improving — a missing case, friction, a question the interview didn't ask that would have caught a problem. If it clears the `using-assist-skill` bar (about the skill not the server), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- **Never write `any` types.** `unknown` + narrowing, or define a proper type. `as any`, `@ts-ignore`, and `as unknown as X` are always wrong here — fix types properly or ask.
- **The spec review checkpoint is non-negotiable.** Always present the full spec and wait for explicit approval before generating any files. Misunderstandings cost one message here; they cost a full rewrite after code is generated.
- **`console.error`, never `console.log`.** For stdio MCP servers, stdout is the JSON-RPC channel. Any `console.log` silently corrupts the transport and breaks the connection. This is the most common cause of "the server doesn't appear" in Claude Code sessions.
- **The folder name, package.json `name`, and McpServer `name` must be consistent.** The McpServer `name` field uses the format `<name>-mcp-server`.
- **The session-start.sh hook is the canonical registration mechanism.** Never edit `.mcp.json` by hand — always regenerate via the script. The hook loops over every directory in `mcp-servers/` automatically.
- **FTS queries must go through `buildFtsQuery()`.** Raw user input in a `MATCH` expression causes runtime errors on inputs containing `"`, `'`, `AND`, `OR`, `NOT`. This is non-negotiable.
- **Tags are normalized at write time** — `normalizeTags()` in every `add()` and `update()` that touches tags. Never normalize at read time.
- **Store methods are async — await every call.** `@libsql/client` returns promises; a missing `await` compiles in some positions and silently returns a Promise object to the tool result. Every public store method starts with `await this.ready;` so the schema exists before any query runs.
- **Table names must be unique across `mcp-servers/`.** In remote mode every server shares one Turso database; a name collision means two servers silently reading each other's rows. `lessons`, `facts`, and `observations` (plus their `_fts` twins) are taken.
- **Smoke tests pass an explicit `dbPath`.** That forces local-file mode, so tests never touch the shared Turso database even when `TURSO_*` is set in the session.
- **`store.close()` in the `main().catch()` handler** — releases the client cleanly (and flushes WAL in local-file mode) so no data is lost on fatal error.
- **The UpdateShape + UpdateSchema split is required** for any update operation with a cross-field "at least one field" constraint. See Step 7 schemas section for the exact pattern and the reason (ZodEffects has no `.shape`).
- **Autonomous repair: one attempt, then explain.** Fix TypeScript and test failures once; if the second attempt fails, give the user the full picture: original error, attempted fix, what went wrong, paths forward.
- **The live protocol smoke-test is required.** A server that builds but doesn't respond to JSON-RPC is not done. Do not mark the server complete until Step 10 passes.
- **Multi-entity servers:** define one Store class per entity with clear naming (`ProjectStore`, `TaskStore`), or one combined Store class if the entities are tightly coupled and always accessed together. Foreign key relationships are expressed in `initSchema()` with `REFERENCES other_table(id) ON DELETE CASCADE`.
