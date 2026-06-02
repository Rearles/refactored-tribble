# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/triage-observations/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) auto-symlinks every `skills/*/` folder into `~/.claude/skills/` at the start of each session. No manual step is needed — just restart your Claude Code session and `triage-observations` will appear in the skills list.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it manually (if not using session-start.sh)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/triage-observations" ~/.claude/skills/triage-observations
```

Verify:

```bash
ls -l ~/.claude/skills/triage-observations   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/triage-observations/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `triage-observations` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

- `assist-skill` MCP server must be running (built and registered via `session-start.sh` or manual setup).
- `assist-memory` MCP server must be running (for the Step 1 context query).

## What the skill produces

When invoked, the skill walks through open observations in the assist-skill backlog and records disposition decisions:

- `planned` — observation promoted to the work queue
- `dismissed` — observation consciously set aside (with optional reason)
- `update` — observation content refined in place
- `delete` — junk entry removed from the store

Artifacts: updated observation statuses in `~/.claude-tools/assist-skill/observations.db`. No files are written to the repo.
