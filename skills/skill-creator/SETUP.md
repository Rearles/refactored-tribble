# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/skill-creator/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/skill-creator" ~/.claude/skills/skill-creator
```

Verify:

```bash
ls -l ~/.claude/skills/skill-creator   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/skill-creator/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `skill-creator` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## What the skill produces

When invoked, the skill creates a new skill folder at `skills/<name>/` (relative to the repo root) containing a conventions-compliant `SKILL.md` and `SETUP.md`. The new skill is itself a *source* — it is inert until symlinked into a discovery path, exactly as described above. The skill-creator offers to perform that symlink as its final step.
