# assist-skill MCP server

A local MCP server that captures and curates **observations about the skills in this repo** — ways an existing skill could be optimized or expanded, ideas for brand-new skills, and points of friction. It's the sibling of `assist-memory`:

- **assist-memory** remembers *how to do the work* (reusable lessons).
- **assist-skill** remembers *how to improve the tools that do the work* (a skill-improvement backlog).

Backed by [libSQL](https://github.com/tursodatabase/libsql) with FTS5 full-text search: point it at a hosted [Turso](https://turso.tech/) database via environment variables and observations persist across every session on every machine; leave them unset and it falls back to a local SQLite file. Transport is stdio — it's a local server consumed by Claude Code / Claude Desktop.

## What's an observation

An observation is one actionable note about a skill:

| Field | Meaning |
|---|---|
| `skill_name` | The target skill, e.g. `create-plan`. For a `new_skill` idea, the proposed name. |
| `kind` | `optimization` · `expansion` · `new_skill` · `friction_bug` · `other` |
| `summary` | Short, scannable label |
| `detail` | The observation in markdown — what could be better and why |
| `trigger` | One-line context: what you were doing when it surfaced |
| `status` | `open` → `planned` → `done` / `dismissed` (lifecycle; new observations start `open`) |
| `tags` | Free-form, lowercased |
| `times_referenced` | How often this observation has informed actual work |

The `status` lifecycle is what keeps the backlog uncluttered: resolve or dismiss observations so the `open` view holds only live ideas.

## Tools (nine)

| Tool | Purpose |
|------|---------|
| `skill_capture_observation` | Capture a new observation |
| `skill_get_observation` | Fetch one by id |
| `skill_list_observations` | List/filter by skill_name, kind, status, tag (paginated) |
| `skill_search_observations` | FTS5 full-text search, bm25-ranked |
| `skill_relevant_observations` | Live backlog (open + planned) for one skill — call before using/editing it |
| `skill_update_observation` | Edit an observation's content |
| `skill_set_status` | Move through open → planned → done/dismissed (with optional audit note) |
| `skill_record_used` | Increment the use counter |
| `skill_delete_observation` | Permanently delete (for junk only — prefer `dismissed`) |

All inputs are validated with Zod `.strict()` schemas. Every tool carries the standard annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`).

## Setup

```bash
cd mcp-servers/assist-skill
npm install      # @libsql/client ships prebuilt binaries — no C++ toolchain needed
npm run build    # produces dist/index.js
npm run smoke-test   # exercises the storage layer end-to-end, no MCP
```

The smoke test runs against a throwaway temp DB and prints a step-by-step trace; you should see observations get captured, filtered, searched, moved through the lifecycle, and deleted.

> In this repo the `SessionStart` hook (`.claude/scripts/session-start.sh`) runs `npm install && npm run build` for every server under `mcp-servers/` automatically, so a fresh session always has `dist/index.js` ready.

### Register with Claude Desktop / Claude Code

Add an entry under `mcpServers`, using the **absolute path** to `dist/index.js`:

```json
{
  "mcpServers": {
    "assist-skill": {
      "command": "node",
      "args": ["<ABSOLUTE_PATH_TO_REPO>/mcp-servers/assist-skill/dist/index.js"]
    }
  }
}
```

- Claude Desktop config: `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) · `%APPDATA%\Claude\claude_desktop_config.json` (Windows) · `~/.config/Claude/claude_desktop_config.json` (Linux)
- Claude Code (this repo): already registered in `.claude/settings.json`.

Restart the client and the server appears in its tool list.

## Data location

**Remote (recommended):** set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in the server's environment and observations live in your Turso database, shared across all sessions. All three assist-* servers can share one Turso database — each owns its own tables. Never commit the token; `.mcp.json` is git-tracked, so credentials stay in the environment.

**Local fallback:** with the variables unset, observations live in `~/.claude-tools/assist-skill/observations.db` (SQLite, WAL mode). Created on first run.

## Architecture

`ObservationStore` (`src/store.ts`) wraps a `@libsql/client` connection — remote Turso when `TURSO_DATABASE_URL` is set, a local SQLite file otherwise. A `observations` table holds canonical data; a FTS5 virtual table `observations_fts` mirrors the searchable columns (`skill_name`, `summary`, `detail`, `trigger`, `tags`) and is kept in sync by triggers. Search ranks with bm25. Tool inputs are Zod schemas (`src/schemas.ts`), domain types live in `src/types.ts`, and `src/index.ts` registers the tools via the modern `server.registerTool()` API over stdio.

The design intentionally mirrors `assist-memory` so the two servers stay easy to reason about together. The differences are the `kind` taxonomy and the `status` lifecycle, which make observations behave like an actionable backlog rather than a flat note store.

## The companion skill

`skills/using-assist-skill/` encodes the consult-then-capture loop: pull a skill's backlog before using or editing it, and capture durable, actionable improvement ideas afterward (gated by a quality bar + dedup step). See that skill's `SETUP.md` to activate it. The server works without the skill — the skill just teaches Claude *when and how* to call these tools.

## Development

```bash
npm run dev          # tsx watch on src/index.ts
npx @modelcontextprotocol/inspector node dist/index.js   # poke the tools interactively
```
