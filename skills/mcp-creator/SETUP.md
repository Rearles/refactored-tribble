# Activating mcp-creator

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/mcp-creator/`) is the **source of truth** — it is not active on its own.

## Claude Code (automatic)

The `session-start.sh` hook in this repo automatically symlinks every skill under `skills/` into `~/.claude/skills/` on every session start. No manual step is needed — `mcp-creator` will appear in the skills list the next time you start a Claude Code session in this repo.

To confirm it's active, check the skills list in your session. `mcp-creator` should appear with its description. If it doesn't:

- Confirm `skills/mcp-creator/SKILL.md` exists and has valid YAML frontmatter with `name: mcp-creator`.
- Run `bash .claude/scripts/session-start.sh` manually to force the symlink step.
- Restart the Claude Code session so it re-scans skills.

## Manual activation (personal scope, outside this repo)

If you want `mcp-creator` available in other projects:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/mcp-creator" ~/.claude/skills/mcp-creator
```

Verify:

```bash
ls -l ~/.claude/skills/mcp-creator   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/mcp-creator/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

## What the skill produces

For each run, `mcp-creator` creates:

- `mcp-servers/<name>/` — a complete TypeScript MCP server with all source files, installed dependencies, a passing build, and passing smoke-tests
- `.mcp.json` — updated to register the new server for current and future Claude Code sessions
- `skills/using-<name>/` — companion consult-then-capture skill (if opted in), auto-symlinked by session-start.sh
- A git commit on the current branch containing all of the above
