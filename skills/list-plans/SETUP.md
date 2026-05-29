# Activating list-plans

This skill is the source of truth in the repo. Activate it by symlinking into a discovery path.

## Claude Code (personal scope)

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/list-plans" ~/.claude/skills/list-plans
```

Verify:
```bash
ls -l ~/.claude/skills/list-plans   # should show the symlink -> repo path
```

## Confirm Claude Code sees it

In a Claude Code session, run `/skills` — `list-plans` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session.

## No prerequisites

`list-plans` only reads `.plan.md` files — no MCP server required.
