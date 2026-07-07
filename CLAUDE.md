# Instructions for Claude Code

This is a personal monorepo of Claude tooling. You're being asked to set up the first MCP server (`assist-memory`) end-to-end. The user is exploring how MCP servers work; treat this as collaborative and explanatory, not just a "ship it" task.

## Project conventions

- **Language:** TypeScript with strict mode, ES modules (`"type": "module"`), targeting Node 20+
- **MCP SDK:** `@modelcontextprotocol/sdk` — use the **modern** `server.registerTool()` API, NOT the deprecated `server.tool()` or manual handler registration
- **Validation:** Zod schemas with `.strict()` for all tool inputs
- **Tool naming:** snake_case with `memory_` prefix for the assist-memory server (e.g. `memory_add_lesson`)
- **Transport:** stdio (this is a local server consumed by Claude Desktop / Claude Code)
- **No `any` types** — use `unknown` and narrow, or define proper types
- **Per-tool annotations required:** `readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`

## Your first task: get `assist-memory` running

The implementation is already written. Your job is to set it up and verify it works.

### Steps

1. **Install dependencies** in `mcp-servers/assist-memory/`:
   ```bash
   cd mcp-servers/assist-memory
   npm install
   ```

2. **Build it:**
   ```bash
   npm run build
   ```
   This should produce `dist/index.js` with no errors. If TypeScript complains, read the error carefully — don't paper over it with `any`.

3. **Run the smoke test** (exercises the SQLite layer directly, no MCP):
   ```bash
   npm run smoke-test
   ```
   You should see lessons get added, searched, updated, and deleted. The database lives at `~/.claude-tools/assist-memory/lessons.db`.

4. **Configure Claude Desktop** to use the server. On the user's system, edit:
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - Linux: `~/.config/Claude/claude_desktop_config.json`

   Add an entry under `mcpServers`:
   ```json
   {
     "mcpServers": {
       "assist-memory": {
         "command": "node",
         "args": ["<ABSOLUTE_PATH_TO_REPO>/mcp-servers/assist-memory/dist/index.js"]
       }
     }
   }
   ```
   Use the **absolute path** to `dist/index.js`. Ask the user for the path if you don't know where the repo lives on their disk.

5. **Tell the user to restart Claude Desktop** and test by saying something like *"add a lesson about batching file reads"* in a new chat. The MCP server should appear in Claude Desktop's tool list.

### When things go wrong

- **`npm install` fails on a native module** — all three servers (assist-memory, assist-project, assist-skill) use `@libsql/client`, which ships prebuilt binaries, so no C++ toolchain is needed. If an error mentions `better-sqlite3`, the checkout or `node_modules` is stale — reinstall and rebuild.
- **Server doesn't appear in Claude Desktop** — check the Claude Desktop logs (Help → Open Logs in the app). Most often it's an incorrect path in the config or a build that didn't actually produce `dist/index.js`.
- **Tools work but no lessons persist** — in remote (Turso) mode, verify `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` are set in the environment the server was launched from; a 403 "Host not in allowlist" error means the environment's network egress policy needs `*.turso.io` added. In local-fallback mode, verify `~/.claude-tools/assist-memory/lessons.db` exists and is being written to — and remember that in ephemeral remote sessions that local file dies with the container, which is exactly what remote mode fixes.

## Don't do these things

- Don't refactor the architecture without asking the user first — they want to learn how this works as-is before changing it.
- Don't add features beyond what's in the spec (no embedding-based search, no remote sync, etc.) until v1 is solid and the user asks.
- Don't replace `@libsql/client` in the assist-* servers with something else — it's the chosen storage layer. (Originally `better-sqlite3`; assist-memory was swapped with the user's approval in July 2026 so lessons persist to a remote Turso database across sessions, and assist-project + assist-skill followed at the user's request. Remote mode activates when `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` are set in the environment; without them each server falls back to the same local SQLite file as before. All three servers share one Turso database, each owning its own tables — `lessons`, `facts`, `observations`. Credentials live in environment settings / Claude Desktop config, never in the repo — `.mcp.json` is git-tracked.)
- Don't switch from stdio to HTTP transport — this is local-only.

## After v1 is working

There's a companion skill at `skills/using-assist-memory/`. It encodes a consult-then-capture loop: query assist-memory at the start of non-trivial tasks, and record durable lessons afterward (gated by a quality bar + dedup step — see the skill and its SETUP.md). The skill is the *source*; it isn't active until symlinked into a discovery path. Once the server is running:

1. Activate the skill by symlinking it into `~/.claude/skills/` (see `skills/using-assist-memory/SETUP.md` for exact commands).
2. Seed the database with a few starter lessons so the system has something to return.

## File map

- `mcp-servers/assist-memory/src/index.ts` — MCP server, tool registrations
- `mcp-servers/assist-memory/src/store.ts` — SQLite layer (`LessonStore` class)
- `mcp-servers/assist-memory/src/schemas.ts` — Zod schemas for tool inputs
- `mcp-servers/assist-memory/src/types.ts` — TypeScript types
- `mcp-servers/assist-memory/src/smoke-test.ts` — exercises the store without MCP
- `mcp-servers/assist-memory/README.md` — human-facing setup docs
