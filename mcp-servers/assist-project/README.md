# assist-project MCP server

Stores and retrieves project-specific facts for the current codebase — naming conventions, schema decisions, API constraints, forbidden patterns, architectural notes. Backed by [libSQL](https://github.com/tursodatabase/libsql) with full-text search: point it at a hosted [Turso](https://turso.tech/) database via environment variables and facts persist across every session on every machine; leave them unset and it falls back to a local SQLite file.

Facts are automatically scoped to the current project (derived from `basename(process.cwd())` at server startup), so a single global database serves multiple repos without collision.

## Tools

### `project_add_fact`

Store a new project-specific fact.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `scope` | string | yes | Broad area: `"database"`, `"api"`, `"conventions"`, `"architecture"` |
| `key` | string | yes | Short label: `"user_table_pk"`, `"forbidden_import"` |
| `value` | string | yes | The fact itself — be specific and actionable |
| `context` | string | yes | When does this matter? Drives FTS retrieval — make it a specific trigger phrase |
| `tags` | string[] | no | Free-form tags, e.g. `["auth", "schema"]` |

Returns the created fact as JSON, including generated `id` and timestamps.

---

### `project_get_fact`

Fetch a single fact by id.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | yes | Fact id, e.g. `fct_a1b2c3d4e5f6` |

Returns the fact as JSON, or an error message if not found.

---

### `project_list_facts`

List facts, newest first, with optional scope/tag filtering and pagination.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `scope` | string | — | Filter to facts in this scope |
| `tag` | string | — | Filter to facts with this tag |
| `limit` | number | 20 | Max results (1–100) |
| `offset` | number | 0 | Skip this many results |

Returns `{ total, count, offset, facts, has_more, next_offset? }`.

---

### `project_search_facts`

Full-text search across scope, key, value, context, and tags using SQLite FTS5 with bm25 ranking.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `query` | string | — | Search terms (natural language; tokens are OR'd) |
| `limit` | number | 10 | Max results (1–50) |

Returns JSON array of facts ordered by relevance. Each includes a `score` field (lower = more relevant).

---

### `project_relevant_facts`

Find facts relevant to a task context. Designed to be called at the **start of work** in an unfamiliar area of the codebase.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `context` | string | — | What you're about to do, e.g. `"adding a new user authentication endpoint"` |
| `limit` | number | 5 | Max facts to return (1–20) |

Returns a markdown-formatted list of matching facts, ordered by relevance. If nothing matches, prompts to add facts via `project_add_fact`.

---

### `project_update_fact`

Update an existing fact. Any field you provide overwrites the old value. Tags **replace** the existing tag list entirely if provided.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | yes | Fact id to update |
| `scope` | string | no | Overwrite scope |
| `key` | string | no | Overwrite key |
| `value` | string | no | Overwrite value |
| `context` | string | no | Overwrite context |
| `tags` | string[] | no | Replace all tags |

At least one field besides `id` must be provided. Returns the updated fact as JSON.

---

### `project_delete_fact`

Permanently delete a fact by id. Cannot be undone.

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `id` | string | yes | Fact id to delete |

Returns a confirmation message, or an error if the fact didn't exist.

---

## Database

**Remote (recommended):** set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the server's environment and facts live in your Turso database, shared across all sessions. All three assist-* servers can share one Turso database — each owns its own tables. Never commit the token; `.mcp.json` is git-tracked, so credentials stay in the environment.

**Local fallback:** with the variables unset, facts are stored in a single global SQLite database:

```
~/.claude-tools/assist-project/facts.db
```

The database is created automatically on first use. A `project` column partitions all rows — facts for `my-repo` are invisible when the server starts in `other-repo`.

**Schema:**
- `facts` — canonical rows with `id`, `project`, `scope`, `key`, `value`, `context`, `tags` (JSON), `created_at`, `updated_at`
- `facts_fts` — FTS5 virtual table mirroring the searchable columns; kept in sync via INSERT/UPDATE/DELETE triggers

---

## Setup

### Requirements

- Node 20+ (`@libsql/client` ships prebuilt binaries, so no C++ toolchain is needed)

### Install and build

```bash
cd mcp-servers/assist-project
npm install
npm run build
```

This produces `dist/index.js`.

### Configure Claude Code / Claude Desktop

Add to your `.mcp.json` or `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "assist-project": {
      "command": "node",
      "args": ["/absolute/path/to/repo/mcp-servers/assist-project/dist/index.js"]
    }
  }
}
```

In this repo, `session-start.sh` auto-generates `.mcp.json` with the correct path on every session start — no manual wiring needed.

### Smoke test

```bash
npm run smoke-test
```

Exercises the store end-to-end against a temporary database. All rows are cleanly scoped to `"smoke-test-project"` and the temp DB is deleted afterward.

---

## Project partitioning

The server derives the project name once at startup:

```typescript
basename(process.cwd())  // e.g. "refactored-tribble"
```

Every read and write silently filters to this value. If you run the same server binary in two different repos, they share the same DB file but see completely separate fact sets. This mirrors the approach used in `assist-memory` and `assist-skill` — one global DB, one config entry, multiple projects.

---

## Related

- `assist-memory` — stores process lessons (how to do work well across sessions)
- `assist-skill` — stores improvement observations about Claude skills
- `assist-project` — stores project-specific facts (this server)
