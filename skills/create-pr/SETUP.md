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

This skill drives `git` plus a GitHub backend. Before first use:

- **Preferred:** install the GitHub CLI `gh` (https://cli.github.com) and authenticate it with `gh auth login`.
- **Alternative (no `gh`):** a **GitHub MCP server** (the `mcp__github__*` tools, as on Claude Code on the web). The skill detects this and uses the MCP equivalents — see the "GitHub backend" table in `SKILL.md`. Note: in this mode remote-branch deletion is best-effort (the MCP merge has no delete-branch option and a restricted git proxy may block `git push --delete`).
- Run the skill from inside a git repository that has a GitHub remote (assumed to be `origin`).

## What the skill produces

When invoked, the skill:

- **Commits** any pending changes on the branch, and **updates `README.md`** at the repo root to reflect what's changing (included in the same commit).
- **Pushes** the current branch to `origin` (setting upstream) — skipping the push only when the branch is already in sync.
- **Opens a pull request** on GitHub from the current branch into the repository's default branch, with a title and body it drafts from the branch's diff. If an open PR already exists for the branch, it updates that PR by pushing instead of creating a duplicate.
- **Summarizes** the PR's changes in chat, then **asks for explicit approval to merge**.
- On approval, **squash-merges** the PR, then **checks out and pulls the default branch** so local state matches origin. If you decline, the PR is left open for review.

Artifacts: the pushed branch, the GitHub PR, the committed README update, and — after approval — the squash-merge commit on the default branch plus an updated local default branch.
