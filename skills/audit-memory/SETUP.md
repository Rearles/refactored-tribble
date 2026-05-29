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

`audit-memory` requires the `assist-memory` MCP server running and connected. See `../../mcp-servers/assist-memory/README.md` for setup. The skill calls `memory_list_lessons`, `memory_update_lesson`, `memory_delete_lesson`, and `memory_search_lessons` — these tools must be available.

## When to run

Run `audit-memory` periodically — every few weeks, or after completing a major project phase. An overgrown or low-quality store degrades retrieval; regular pruning keeps it useful.
