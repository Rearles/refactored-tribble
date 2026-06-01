# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/new-branch/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/new-branch" ~/.claude/skills/new-branch
```

Verify:

```bash
ls -l ~/.claude/skills/new-branch   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/new-branch/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `new-branch` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

This skill drives the `git` and (optionally) GitHub (`gh`) CLIs. Before first use:

- Run it from inside a git repository that has a GitHub remote (assumed to be `origin`).
- Install the GitHub CLI (`gh`, https://cli.github.com) for default-branch resolution; without it, the skill falls back to `git symbolic-ref refs/remotes/origin/HEAD`.

## What the skill produces

When invoked, the skill:

- **Resolves** the repository's default branch from GitHub (never assuming `main`).
- **Syncs** that branch locally by checking it out and pulling the latest from `origin` (`--ff-only`).
- **Creates** a new local feature branch off the freshly-pulled default tip.

Artifacts: a new local branch starting from origin's default-branch tip, with no upstream set yet (the companion `create-pr` skill sets the upstream on first push).
