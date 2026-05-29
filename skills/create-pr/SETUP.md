# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/create-pr/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/create-pr" ~/.claude/skills/create-pr
```

Verify:

```bash
ls -l ~/.claude/skills/create-pr   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/create-pr/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `create-pr` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## Requirements

This skill drives the `git` and GitHub (`gh`) CLIs. Before first use:

- Install the GitHub CLI: `gh` (https://cli.github.com).
- Authenticate it: `gh auth login`.
- Run the skill from inside a git repository that has a GitHub remote (assumed to be `origin`).

## What the skill produces

When invoked, the skill:

- **Pushes** the current branch to `origin` — only if the branch is missing from GitHub or has commits not yet on the remote (it skips the push when the branch is already in sync).
- **Opens a pull request** on GitHub from the current branch into the repository's default branch, with a title and body it drafts from the branch's diff. If an open PR already exists for the branch, it updates that PR by pushing instead of creating a duplicate.

The only artifact is the GitHub PR (and the pushed branch); it does not create or modify local files.
