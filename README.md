# claude-tools

A personal monorepo of tools that extend Claude — MCP servers, skills, and other utilities that make Claude more effective on coding, planning, and memory tasks.

This mirrors the kind of "AI toolbelt" repo many teams are building internally, but built for personal use with Claude (Claude Desktop, Claude Code, and the Claude.ai chat interface).

## Repo layout

```
claude-tools/
├── mcp-servers/
│   ├── assist-memory/        # Persistent lesson storage: add, search, update, delete (SQLite + FTS5)
│   └── assist-skill/         # Skill-improvement backlog: capture/curate observations about skills (SQLite + FTS5)
├── skills/                   # Markdown skills that shape Claude's behavior in Claude Code
│   ├── archive-plan/         # Mark a plan as abandoned
│   ├── assist-mcp-fallback/  # Call the assist-* MCP tools via a CLI wrapper when they aren't session-native
│   ├── audit-memory/         # Prune stale/duplicate lessons from assist-memory
│   ├── continue-plan/        # Resume a paused or not-started plan
│   ├── create-plan/          # Create a structured implementation plan
│   ├── create-pr/            # Commit, push, open a GitHub PR, then summarize + squash-merge + delete branch on approval
│   ├── implement-plan/       # Execute a plan step by step
│   ├── list-plans/           # Status dashboard of all plans
│   ├── new-branch/           # Create a feature branch off a freshly-pulled default branch
│   ├── review-plan/          # Audit a plan before execution
│   ├── seed-memory/          # Bootstrap assist-memory with starter lessons
│   ├── skill-creator/        # Scaffold a new skill (SETUP.md + SKILL.md)
│   ├── split-plan/           # Split an oversized plan into two linked plans
│   ├── using-assist-memory/  # Consult/capture lessons at the start and end of tasks
│   └── using-assist-skill/   # Consult/capture skill-improvement observations when using a skill
├── scripts/                  # Repo tooling
│   ├── mcp-call.mjs          # Stdio MCP client — call assist-* tools from the CLI as a session-independent fallback
│   └── mcp-call.test.mjs     # Smoke test for mcp-call.mjs (runs against a throwaway temp DB)
├── .claude/                  # SessionStart hook: builds servers, writes .mcp.json, links skills
├── .mcp.json                 # Project-scoped MCP registration (generated from mcp-servers/)
└── CLAUDE.md                 # Top-level instructions for Claude Code
```

## What's here today

### MCP Servers

- **assist-memory** — lets Claude store, search, update, and delete reusable lessons (e.g. "when refactoring 3+ files, plan migration order first"). Backed by SQLite with FTS5 full-text search. Lives at `mcp-servers/assist-memory/`.
- **assist-skill** — captures and curates observations about the repo's *skills* themselves: optimizations, expansions, new-skill ideas, and friction. Each observation has a `kind` and an `open → planned → done/dismissed` status lifecycle so the backlog stays actionable and uncluttered. Backed by SQLite with FTS5. Lives at `mcp-servers/assist-skill/`.

### Skills — Planning lifecycle

A full plan-driven development loop:

- **create-plan** — creates a structured `.plans/` file with ordered todos, context, and metadata; designed to minimize token usage during execution.
- **implement-plan** — executes a not-started plan step by step, updating the plan file as it progresses; integrates with assist-memory.
- **continue-plan** — resumes an in-progress or not-started plan; picks up from the first incomplete step.
- **review-plan** — deep pre-execution audit: checks context accuracy, todo ordering, scope fit, and conflicts with other active plans.
- **split-plan** — splits an oversized plan (15+ todos) into two linked plans at a named split point.
- **archive-plan** — marks a plan as abandoned; records the reason and captures any partial insights to assist-memory.
- **list-plans** — formatted status dashboard of all plans in `.plans/` (status, progress, title, date).

### Skills — GitHub workflow

- **new-branch** — starts a new feature branch off an up-to-date base: resolves the repository's default branch from GitHub (never assuming `main`), checks it out, pulls the latest from `origin`, then creates the new branch off that freshly-pulled tip. Guards against a dirty working tree and pre-existing branch names.
- **create-pr** — commits any uncommitted/untracked changes, updates `README.md` to reflect what's in the PR, pushes the branch to `origin`, and opens a pull request to the default branch. After opening, it summarizes the changes, asks for explicit merge approval, then squash-merges, deletes the merged branch (local always; remote best-effort), and syncs the local default branch. Works with the `gh` CLI or, when it's absent, a GitHub MCP server (`mcp__github__*`). Handles the full flow in one invocation.

### Skills — Memory

- **using-assist-memory** — consult-then-capture loop: queries assist-memory before non-trivial tasks and records durable lessons afterward (gated by a quality bar + dedup step).
- **audit-memory** — reviews the store for zero-use, stale, or duplicate lessons and prunes or updates them; designed to run periodically to keep the store signal-rich.
- **seed-memory** — bootstraps an empty or sparse store with a curated set of starter lessons across four categories.

### Skills — Skill improvement

- **using-assist-skill** — consult-then-capture loop for the skills themselves: pulls a skill's open backlog from assist-skill before you use or edit it, and captures durable, actionable improvement observations afterward (gated by a quality bar + dedup step). The sibling of `using-assist-memory` — insight about the *work* goes to assist-memory, insight about the *skill* goes to assist-skill.

### Skills — Meta

- **skill-creator** — scaffolds a new skill directory under `skills/` with correctly formatted `SETUP.md` and `SKILL.md` files matching repo conventions.
- **assist-mcp-fallback** — keeps the assist-memory / assist-skill loops working when their MCP tools aren't connected in the session: routes the same `memory_*` / `skill_*` calls through the `scripts/mcp-call.mjs` stdio wrapper, which performs the MCP handshake, calls the tool(s), and prints the result. The wrapper supports inline/`@file`/stdin args, `--json` (full result), `--schema <tool>`, `--timeout`, and `--batch` (many calls over one process per server — a multi-call loop in roughly the time of one). The `using-assist-memory` and `using-assist-skill` skills point at it as a fallback so the consult-then-capture habits never silently break.

## Getting started

### If you're a human

See `mcp-servers/assist-memory/README.md` for MCP server setup instructions.

To activate a skill, symlink it into a Claude Code discovery path:

```bash
# Personal scope (available in every project on this machine)
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/<skill-name>" ~/.claude/skills/<skill-name>
```

Each skill's `SETUP.md` has the exact commands and requirements.

### If you're Claude Code

Read `CLAUDE.md` next.

MCP servers and skills register automatically when a session opens this repo: a
`SessionStart` hook (`.claude/scripts/session-start.sh`) builds each server under
`mcp-servers/`, regenerates the project-scoped `.mcp.json` from that directory, and
symlinks every skill into `~/.claude/skills/`. The servers are auto-approved via
`enableAllProjectMcpServers` in `.claude/settings.json`, so dropping a new server
into `mcp-servers/` is enough — no manual MCP config. (Note: `.mcp.json` is Claude
Code's project-scope mechanism; an `mcpServers` block in `settings.json` is the
Claude Desktop format and is ignored by Claude Code.)

## What's coming

Open ideas being explored:

- `decision-log` MCP server — lightweight ADRs stored and queryable across sessions
- `project-conventions` MCP server — codebase-specific rules Claude can retrieve on demand
- `task-tracker` MCP server — persistent todos that survive conversation boundaries
