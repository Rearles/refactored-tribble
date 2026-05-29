# Activating seed-memory

This skill is the source of truth in the repo. Activate it by symlinking into a discovery path.

## Claude Code (personal scope)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/seed-memory" ~/.claude/skills/seed-memory
```

Verify:
```bash
ls -l ~/.claude/skills/seed-memory   # should show the symlink -> repo path
```

## Confirm Claude Code sees it

In a Claude Code session, run `/skills` — `seed-memory` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session.

## Prerequisites

`seed-memory` requires the `assist-memory` MCP server running and connected. See `../../mcp-servers/assist-memory/README.md` for setup. The skill calls `memory_list_lessons` and `memory_add_lesson` — these tools must be available.
