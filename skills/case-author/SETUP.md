# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/case-author/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

> **This repo auto-symlinks skills** via `.claude/scripts/session-start.sh`, which links every `skills/*` folder into `~/.claude/skills/` at session start. `case-author` becomes active on the next Claude Code session — no manual step needed.

### Symlink it manually (personal scope), if needed

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/case-author" ~/.claude/skills/case-author
```

Verify:

```bash
ls -l ~/.claude/skills/case-author   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/case-author/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `case-author` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## What the skill produces

- A TypeScript module under `src/engine/world/<slug>.ts` in the **build repo** that calls the builder API (`src/engine/authoring.ts`) and exports a validated `AuthoredWorld` (places, people, factions, case cores).
- Updates to `src/engine/world/index.ts` when a new world should become the default.
- Mirrored `assist-project` facts (`scope: "case"` and `scope: "faction"`) for each authored piece.
- No code is generated beyond the authored data module — procgen (the case generator) consumes the `AuthoredWorld` separately.
