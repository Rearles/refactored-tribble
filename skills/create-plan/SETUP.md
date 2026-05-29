# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/create-plan/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/create-plan" ~/.claude/skills/create-plan
```

Verify:

```bash
ls -l ~/.claude/skills/create-plan   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/create-plan/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `create-plan` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## What the skill produces

When invoked, the skill creates plan files at `.plans/<slug>_<hash>.plan.md` relative to the current repo root. The `.plans/` directory is created automatically on first use. You may want to add it to `.gitignore` if you prefer to keep plans local, or commit it if you want plans tracked in version control.
