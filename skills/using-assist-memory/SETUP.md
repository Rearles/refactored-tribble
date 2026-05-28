# Activating this skill

A skill only becomes active when it lives in a directory Claude Code (or Claude Desktop) scans for skills. The copy in this repo (`claude-tools/skills/using-assist-memory/`) is the **source of truth** — it is not active on its own. You activate it by symlinking it into a discovery path, which keeps the repo as the single place you edit.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine):
  `~/.claude/skills/`
- **Project** (available to anyone who has this repo checked out):
  `<repo>/.claude/skills/`

For a personal exploration project, personal scope is the right default.

### Symlink it (personal scope)

From the repo root, with the repo's absolute path:

```bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/using-assist-memory" ~/.claude/skills/using-assist-memory
```

Verify:

```bash
ls -l ~/.claude/skills/using-assist-memory   # should show the symlink -> repo path
```

Because it's a symlink, editing `skills/using-assist-memory/SKILL.md` in the repo updates the live skill immediately — no copy step.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `using-assist-memory` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session so it re-scans skills at startup.

## Claude Desktop

Claude Desktop discovers skills differently from Claude Code and the path/behavior has changed across versions. Check the current docs at https://docs.claude.com before wiring it up there. The MCP server (assist-memory) and the skill are independent: the server can be used without the skill, and the skill just encodes *when and how* to call the server's tools.

## Prerequisite

This skill is useless without the `assist-memory` MCP server running and connected. Make sure that's set up first (see `../../mcp-servers/assist-memory/README.md`). The skill calls these tools, which must be available:
`memory_relevant_lessons`, `memory_search_lessons`, `memory_record_used`,
`memory_add_lesson`, `memory_update_lesson`.

## A note on the capture loop (read before changing this skill)

The user's intent is an expanding, robust knowledge base. The skill deliberately gates lesson-writing behind a quality bar and a search-before-add dedup step. Do **not** rewrite it to capture after every action/command/thought — that was explicitly considered and rejected because it floods the store with low-signal entries and makes retrieval worse. If the user later wants more aggressive capture, raise the tradeoff with them rather than silently loosening the bar.
