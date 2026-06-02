# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/game-concept-builder/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/game-concept-builder" ~/.claude/skills/game-concept-builder
```

Verify:

```bash
ls -l ~/.claude/skills/game-concept-builder   # should show the symlink → repo path
```

Because it's a symlink, editing `skills/game-concept-builder/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Auto-activation in this repo

This repo's `SessionStart` hook (`.claude/scripts/session-start.sh`) symlinks every skill under `skills/` into `~/.claude/skills/` at session start. So `game-concept-builder` becomes active automatically on the next session — no manual step needed. Restart the Claude Code session to pick it up now.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `game-concept-builder` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## What the skill produces

- A single living **`docs/GAME_CONCEPT.md`** in the **build repo** (not this toolbelt) — a comprehensive Game Concept Document built section by section through a guided, exploratory interview. It grows in place across the session and remains the source of truth for the game's design.
- A **Build Roadmap** inside that document listing the prioritized implementation chunks (skeleton → core-loop prototype → vertical slice).
- A **handoff to `create-plan`** — the skill invokes the repo's `create-plan` skill to turn the concept doc's vertical slice into trackable implementation plans, with plans and code landing in the build repo. It does not produce game code itself; `create-plan` / `implement-plan` own the build.
