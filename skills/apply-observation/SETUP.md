# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/apply-observation/`) is the **source of truth** — it is not active on its own.

> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) auto-symlinks every `skills/*/` folder into `~/.claude/skills/` at the start of each session. No manual step is needed — just restart your Claude Code session and `apply-observation` will appear in the skills list.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it manually (if not using session-start.sh)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/apply-observation" ~/.claude/skills/apply-observation
```

Verify:

```bash
ls -l ~/.claude/skills/apply-observation   # should show the symlink → repo path
```

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `apply-observation` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

- `assist-skill` MCP server must be running.
- `assist-memory` MCP server must be running (for Step 1 context query).
- Run from the repo root so `git add` and `git commit` operate on the correct working tree.

## What the skill produces

When invoked, the skill:

- **Reads** one open or planned observation from the assist-skill backlog.
- **Edits** the target `skills/<name>/SKILL.md` with the change described in the observation's detail.
- **Marks** the observation `done` in the backlog.
- **Commits** the SKILL.md change.

Artifacts: one modified `skills/<name>/SKILL.md` committed to the current branch, and one observation moved to `done` status in `~/.claude-tools/assist-skill/observations.db`.
