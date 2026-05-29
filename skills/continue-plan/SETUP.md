# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/continue-plan/`) is the **source of truth** — symlink it into a discovery path so edits take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/continue-plan" ~/.claude/skills/continue-plan
```

Verify:

```bash
ls -l ~/.claude/skills/continue-plan   # should show the symlink → repo path
```

### Confirm Claude Code sees it

In a Claude Code session, run `/skills`. `continue-plan` should appear with its description. If it doesn't:

- Confirm the symlink points at the folder, not the `.md` file
- Confirm `SKILL.md` frontmatter has valid `name` and `description` fields
- Restart the Claude Code session

## Prerequisites

- Plans in `.plans/` created by the `create-plan` skill
- `using-assist-memory` MCP server running and connected (required for Step 5 lesson capture)

## Skill family

These skills work as a pipeline:

```
create-plan → implement-plan → (lessons flow back via using-assist-memory)
                    ↑
              continue-plan  (resumes in-progress plans)
```
