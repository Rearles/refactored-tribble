# claude-tools

A personal monorepo of tools that extend Claude — MCP servers, skills, and other utilities that make Claude more effective on coding and planning tasks.

This mirrors the kind of "AI toolbelt" repo many teams are building internally, but built for personal use with Claude (Claude Desktop, Claude Code, and the Claude.ai chat interface).

## Repo layout

```
claude-tools/
├── mcp-servers/              # MCP servers Claude can call as tools
│   └── assist-memory/        # Persistent, retrievable lessons learned (v1)
├── skills/                   # Markdown skills that nudge Claude's behavior
│   └── using-assist-memory/
└── CLAUDE.md                 # Top-level instructions for Claude Code
```

## What's here today

- **assist-memory** — an MCP server that lets Claude store, search, update, and delete reusable lessons (e.g. "when refactoring 3+ files, plan migration order first"). Backed by SQLite with full-text search.
- **using-assist-memory** — a skill that tells Claude to consult assist-memory at the start of non-trivial tasks and capture durable lessons afterward.

## What's coming

Open ideas being explored:
- `create-plan` / `implement-plan` skills (mirror of common dev-agent patterns)
- `decision-log` MCP server (lightweight ADRs)
- `project-conventions` MCP server (codebase-specific rules)
- `task-tracker` MCP server (persistent todos across conversations)

## Getting started

If you're a human reading this, see `mcp-servers/assist-memory/README.md` for setup instructions.

If you're Claude Code, read `CLAUDE.md` next.
