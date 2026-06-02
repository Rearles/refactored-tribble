# Activating mcp-server-auditor

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/mcp-server-auditor/`) is the **source of truth** — it is not active on its own.

## Claude Code (automatic in this repo)

The `session-start.sh` hook automatically symlinks every skill under `skills/` into `~/.claude/skills/` on every session start. No manual step is needed — `mcp-server-auditor` will appear in the skills list the next time you start a Claude Code session in this repo.

To confirm it's active, check the skills list in your session. `mcp-server-auditor` should appear with its description.

If it doesn't appear:
- Run `bash .claude/scripts/session-start.sh` to force the symlink step.
- Restart the Claude Code session so it re-scans the skills directory.

## Manual activation (personal scope, other projects)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/mcp-server-auditor" ~/.claude/skills/mcp-server-auditor
```

Verify:

```bash
ls -l ~/.claude/skills/mcp-server-auditor   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/mcp-server-auditor/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

## What the skill produces

- One `.plan.md` file per MCP server that had at least one approved improvement (created via `create-plan`, lives in `.plans/`)
- An audit summary in chat showing servers reviewed, plans created, and findings rejected or skipped
- Optional lessons captured to `assist-memory` if the audit surfaced reusable insights about MCP server quality
- Optional observations captured to `assist-skill` if the skill itself showed something worth improving
