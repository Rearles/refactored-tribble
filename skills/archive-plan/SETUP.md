# Activating archive-plan

This skill is the source of truth in the repo. Activate it by symlinking into a discovery path.

## Claude Code (personal scope)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/archive-plan" ~/.claude/skills/archive-plan
```

Verify:
```bash
ls -l ~/.claude/skills/archive-plan   # should show the symlink -> repo path
```

## Confirm Claude Code sees it

In a Claude Code session, run `/skills` — `archive-plan` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session.

## Prerequisites

`archive-plan` optionally calls assist-memory tools to capture lessons from archived plans. For full functionality, have the `assist-memory` MCP server running (see `../../mcp-servers/assist-memory/README.md`). The skill works without it — lesson capture will simply be skipped.
