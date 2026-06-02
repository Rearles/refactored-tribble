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

## Dependencies — the assist stores

This skill leans on the repo's MCP servers and stays in sync with the design doc:

- **`assist-project`** holds the progress tracker (`scope: "progress"`, keys `tracker` and `current`), structured design facts, and a mirror of the §15.3 decision log. **Scoping rule:** facts partition by `basename(cwd)` of the server process, so all `assist-project` calls must run with the **build-repo root** as the working directory or facts scatter across partitions.
- **`assist-memory`** holds reusable *process* lessons, consulted at the start and captured at the end.
- Build the servers first (`npm install && npm run build` under `mcp-servers/<name>/`). If they aren't connected natively in the session, the skill routes the same calls through the **`assist-mcp-fallback`** skill's wrapper (`scripts/mcp-call.mjs`) — which must likewise be invoked from the build-repo root for correct project scoping.

## What the skill produces

- A single living **`docs/GameConceptDocument.md`** in the **build repo** (not this toolbelt) — a comprehensive Game Concept Document built across a fixed 15-section framework (Concept · Game Mechanic · Challenge · World · Levels · Bosses · Enemies · Obstacles · Player · Economy · Game Flow · Controls/UI · Audio & Visual Identity · Technical Foundation · Scope & Roadmap) through a guided, exploratory interview. The tech stack is deliberately deferred until §14. It grows in place across sessions and remains the source of truth for the game's design.
- A **§15.3 Living Decision Log** capturing every significant decision and its reasoning, and an **MVP slice + milestones** (§15) that scope the build.
- A **handoff to `create-plan`** — the skill invokes the repo's `create-plan` skill to turn the doc's MVP slice into trackable implementation plans, with plans and code landing in the build repo. It does not produce game code itself; `create-plan` / `implement-plan` own the build.
