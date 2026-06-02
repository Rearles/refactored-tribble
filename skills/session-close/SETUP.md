# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/session-close/`) is the **source of truth** — it is not active on its own.

> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) auto-symlinks every `skills/*/` folder into `~/.claude/skills/` at the start of each session. No manual step is needed — just restart your Claude Code session and `session-close` will appear in the skills list.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it manually (if not using session-start.sh)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/session-close" ~/.claude/skills/session-close
```

Verify:

```bash
ls -l ~/.claude/skills/session-close   # should show the symlink → repo path
```

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `session-close` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

- `assist-memory` and `assist-skill` MCP servers should be running for the capture steps (Steps 3–4). If they aren't, the fallback commands in Step 3 cover the lesson capture path.
- Run from the repo root so `git status` and `git log` report on the correct working tree.

## What the skill produces

When invoked, the skill:

- **Surfaces** any uncommitted changes and optionally commits them.
- **Lists** any in-progress plans so nothing is forgotten at session end.
- **Prompts** for lesson and skill observation captures (gated — most runs produce nothing).
- **Prints** a session summary (commits, plan state, captures, uncommitted files).

No artifacts are written to the repo unless the user approves a commit in Step 1.
