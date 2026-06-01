# Activating this skill

A skill only becomes active when it lives in a directory Claude Code (or Claude Desktop) scans for skills. The copy in this repo (`skills/using-assist-skill/`) is the **source of truth** — it is not active on its own. You activate it by symlinking it into a discovery path, which keeps the repo as the single place you edit.

## The easy path: the session-start hook does it for you

This repo's `SessionStart` hook (`.claude/scripts/session-start.sh`) symlinks **every** folder under `skills/` into `~/.claude/skills/` at the start of each Claude Code session, and builds the MCP servers. So in Claude Code, `using-assist-skill` is activated automatically the next time you start a session — no manual step required. The manual instructions below are for Claude Desktop, or if you want it active without starting a fresh session.

## Claude Code (manual)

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
ln -s "$(pwd)/skills/using-assist-skill" ~/.claude/skills/using-assist-skill
```

Verify:

```bash
ls -l ~/.claude/skills/using-assist-skill   # should show the symlink -> repo path
```

Because it's a symlink, editing `skills/using-assist-skill/SKILL.md` in the repo updates the live skill immediately — no copy step.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `using-assist-skill` should appear with its description. If it doesn't:
- Confirm the symlink target exists and points at the folder (not the `.md` file).
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description`.
- Restart the Claude Code session so it re-scans skills at startup.

## Claude Desktop

Claude Desktop discovers skills differently from Claude Code and the path/behavior has changed across versions. Check the current docs at https://docs.claude.com before wiring it up there. The MCP server (assist-skill) and the skill are independent: the server can be used without the skill, and the skill just encodes *when and how* to call the server's tools.

## Prerequisite

This skill is useless without the `assist-skill` MCP server running and connected. Make sure that's set up first (see `../../mcp-servers/assist-skill/README.md`). The skill calls these tools, which must be available:
`skill_relevant_observations`, `skill_search_observations`, `skill_record_used`,
`skill_capture_observation`, `skill_update_observation`, `skill_set_status`.

## A note on the capture loop (read before changing this skill)

The user's intent is an expanding, robust, **actionable** backlog of skill improvements. The skill deliberately gates capture behind a quality bar (about-the-skill, actionable, durable) and a search-before-capture dedup step, and it relies on `skill_set_status` to keep resolved items out of the `open` view. Do **not** rewrite it to capture an observation after every skill invocation — that floods the backlog with noise and makes triage useless. If the user later wants more aggressive capture, raise the tradeoff with them rather than silently loosening the bar.

## Relationship to `using-assist-memory`

These two skills are siblings and the boundary matters:

- **Insight about the *work*** ("leaf-first refactors avoid broken intermediate states") → `assist-memory`.
- **Insight about a *skill*** ("create-plan re-reads files already in context") → `assist-skill`.

When you finish a task you may capture in *both* stores — but each entry goes to the store that matches what the insight is about.
