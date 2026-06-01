# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/assist-mcp-fallback/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/assist-mcp-fallback" ~/.claude/skills/assist-mcp-fallback
```

Verify:

```bash
ls -l ~/.claude/skills/assist-mcp-fallback   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/assist-mcp-fallback/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `assist-mcp-fallback` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

This skill drives the wrapper at `scripts/mcp-call.mjs`. Before first use:

- Run from inside this repo (the wrapper resolves servers from `<repo>/.mcp.json`).
- Have Node.js 20+ on `PATH` (the same runtime the servers use).
- Have the MCP servers built — `mcp-servers/assist-memory/dist/index.js` and `mcp-servers/assist-skill/dist/index.js`. The repo's `SessionStart` hook builds them automatically; otherwise run `npm run build` in each server directory.

The wrapper supports: inline / `@file` / stdin (`-`) args · `--json` (full result) · `--schema <tool>` · `--timeout <ms>` (or `MCP_CALL_TIMEOUT`) · `--batch <file.ndjson|->` (many calls over one process per server). A smoke test lives alongside it: `node scripts/mcp-call.test.mjs` (runs against a throwaway temp DB).

## What the skill produces

This skill produces no files of its own — it teaches Claude to route `memory_*` / `skill_*` tool calls through `scripts/mcp-call.mjs` when the native MCP tools aren't callable in the session. The side effects are whatever the underlying tools do: reads from, and writes to, the assist-memory / assist-skill SQLite stores at `~/.claude-tools/assist-*/`.
