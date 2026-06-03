# Activating audit-memory

This skill is the source of truth in the repo. Activate it by symlinking into a discovery path.

## Claude Code (personal scope)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/audit-memory" ~/.claude/skills/audit-memory
```

Verify:
```bash
ls -l ~/.claude/skills/audit-memory   # should show the symlink -> repo path
```

## Confirm Claude Code sees it

In a Claude Code session, run `/skills` — `audit-memory` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session.

## Prerequisites

`audit-memory` audits all three assist-* data stores, so it needs whichever of these MCP servers you intend to audit running and connected (see each server's `README.md` under `../../mcp-servers/`):

- **assist-memory** — `memory_list_lessons`, `memory_search_lessons`, `memory_update_lesson`, `memory_delete_lesson`
- **assist-project** — `project_list_facts`, `project_search_facts`, `project_update_fact`, `project_delete_fact`
- **assist-skill** — `skill_list_observations`, `skill_search_observations`, `skill_update_observation`, `skill_delete_observation`

You can audit a subset; only the selected store's server needs to be connected. If a server isn't directly available in the session, the skill falls back to `node scripts/mcp-call.mjs <server> <tool> '{}'`.

## When to run

Run `audit-memory` periodically — every few weeks, or after completing a major project phase. Overgrown or low-quality stores degrade retrieval; regular pruning keeps them useful. For disposition of *open* assist-skill observations, use `triage-observations` instead — this skill handles pruning hygiene (zero-use, stale, duplicate, resolved cleanup).
