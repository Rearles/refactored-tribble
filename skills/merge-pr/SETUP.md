# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/merge-pr/`) is the **source of truth** — it is not active on its own.

> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) auto-symlinks every `skills/*/` folder into `~/.claude/skills/` at the start of each session. No manual step is needed — just restart your Claude Code session and `merge-pr` will appear in the skills list.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it manually (if not using session-start.sh)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/merge-pr" ~/.claude/skills/merge-pr
```

Verify:

```bash
ls -l ~/.claude/skills/merge-pr   # should show the symlink → repo path
```

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `merge-pr` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

- **`gh` CLI** — must be installed and authenticated (`gh auth status`). All PR operations use `gh`. Install: https://cli.github.com
- **Git** — must be inside a git repository with a GitHub remote set as `origin`.
- `assist-memory` MCP server should be running for the Step 1 lesson query (optional but recommended).

## What the skill produces

When invoked, the skill:

- **Checks** the PR for four readiness conditions: not a draft, CI passing, no merge conflicts, reviews approved.
- **Merges** using the chosen strategy (squash / merge / rebase) with `--delete-branch`.
- **Cleans up** the local working tree by checking out the default branch and pulling.

Artifacts: the PR is merged on GitHub, the remote branch is deleted, and the local working tree is on the freshly-pulled default branch.
