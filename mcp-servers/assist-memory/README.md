# assist-memory

A local MCP server that gives Claude persistent, retrievable lessons learned. Store insights from one task, retrieve them in another.

Storage is [libSQL](https://github.com/tursodatabase/libsql): point it at a hosted [Turso](https://turso.tech/) database via environment variables and lessons persist across every session on every machine; leave them unset and it falls back to a local SQLite file.

## What's a "lesson"?

A small piece of reusable wisdom — a pattern, a gotcha, a workflow that worked well. Each lesson has:

- **title** — short human label
- **content** — the lesson itself, in markdown
- **applies_when** — a one-line trigger phrase (the most important field for retrieval)
- **tags** — free-form labels for filtering

Example: *"When a task touches 3+ files in the same area, read them all in one batch before writing code."*

## Tools exposed

| Tool | Purpose |
|---|---|
| `memory_add_lesson` | Save a new lesson |
| `memory_get_lesson` | Fetch by id |
| `memory_list_lessons` | List (newest first, optional tag filter, paginated) |
| `memory_search_lessons` | Full-text search with bm25 ranking |
| `memory_relevant_lessons` | Find lessons matching a task description (call at task start) |
| `memory_update_lesson` | Edit an existing lesson |
| `memory_delete_lesson` | Permanently delete |
| `memory_record_used` | Bump the times_referenced counter |

## Setup

### 1. Install and build

```bash
cd mcp-servers/assist-memory
npm install
npm run build
```

`@libsql/client` ships prebuilt native binaries for the local-file mode, so no C++ toolchain is needed.

### 2. Verify it works

```bash
npm run smoke-test
```

This exercises the SQLite layer end-to-end against a throwaway temp database. You should see a series of `✓` lines and `🎉 All smoke tests passed.` at the end.

> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) runs
> `npm install && npm run build` for every server under `mcp-servers/` automatically,
> and regenerates `.mcp.json` so the server is registered each session. No manual
> build or config step is needed for Claude Code in this repo.

### 3. Wire it into Claude Desktop

Find your Claude Desktop config file:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

Add an entry (replace the path with your actual repo location):

```json
{
  "mcpServers": {
    "assist-memory": {
      "command": "node",
      "args": ["/absolute/path/to/claude-tools/mcp-servers/assist-memory/dist/index.js"],
      "env": {
        "TURSO_DATABASE_URL": "libsql://<your-db>.turso.io",
        "TURSO_AUTH_TOKEN": "<token>"
      }
    }
  }
}
```

Restart Claude Desktop. In a new chat, you should see assist-memory listed under the tool/MCP picker. Try saying:

> Add a lesson called "Read errors carefully" with applies_when "encountering a compiler error" and content "Read the full error message before guessing — the first line often points at the wrong file."

Then in another chat:

> Find relevant lessons for "fixing a TypeScript build error"

## Where data lives

**Remote (recommended):** set both of these in the server's environment and lessons live in your Turso database, shared across all sessions:

```bash
TURSO_DATABASE_URL=libsql://<your-db>.turso.io
TURSO_AUTH_TOKEN=<token from the Turso dashboard>
```

- **Claude Code (web/remote):** add both as environment variables in the environment's settings, and add `*.turso.io` to the network egress allowlist if the environment restricts outbound domains.
- **Claude Desktop:** add an `"env": { ... }` block to the server entry in `claude_desktop_config.json` (see below).
- Never commit the token — `.mcp.json` is git-tracked, so credentials stay in the environment, not the repo.

**Local fallback:** with the variables unset, lessons live in `~/.claude-tools/assist-memory/lessons.db` — a single SQLite file you can inspect with the `sqlite3` CLI:

```bash
sqlite3 ~/.claude-tools/assist-memory/lessons.db
sqlite> .tables
sqlite> SELECT id, title, applies_when FROM lessons;
```

## Architecture (one-paragraph version)

`src/store.ts` is a `LessonStore` class wrapping a `@libsql/client` connection — remote Turso when `TURSO_DATABASE_URL` is set, a local SQLite file otherwise. The schema is one table (`lessons`) plus an FTS5 virtual table (`lessons_fts`) kept in sync via three triggers. Full-text search uses bm25 ranking — lower scores are more relevant. `src/index.ts` registers eight MCP tools that delegate to the store, and starts a stdio transport. `src/schemas.ts` holds Zod schemas; `src/types.ts` holds the TypeScript interfaces.

## Development

```bash
npm run dev        # watch mode (tsx)
npm run build      # compile to dist/
npm run smoke-test # exercise the store
npm start          # run the compiled server
```

To test the server interactively without Claude Desktop, use the MCP inspector:

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```
