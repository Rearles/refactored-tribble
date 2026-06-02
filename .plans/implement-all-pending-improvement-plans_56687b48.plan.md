---
title: "Implement all pending improvement plans"
type: feature
created: "2026-06-02"
status: in-progress
related: [
  "improve-mcp-server-assist-memory_b1c6943d.plan.md",
  "improve-mcp-server-assist-skill_600823ad.plan.md",
  "improve-skill-archive-plan_fe0e207e.plan.md",
  "improve-skill-assist-mcp-fallback_f683c271.plan.md",
  "improve-skill-audit-memory_454fbb70.plan.md",
  "improve-skill-implement-plan_65b4aadb.plan.md",
  "improve-skill-list-plans_10879770.plan.md",
  "improve-skill-mcp-server-auditor_35171a12.plan.md",
  "improve-skill-new-branch_11ff58d5.plan.md",
  "improve-skill-review-plan_0d0fe751.plan.md",
  "improve-skill-skill-auditor_83a8278e.plan.md",
  "improve-skill-skill-creator_51ff30d0.plan.md",
  "improve-skill-split-plan_7f8439ec.plan.md",
  "improve-skill-using-assist-memory_2ec07e71.plan.md",
  "improve-skill-using-assist-skill_ce65cff4.plan.md"
]
---

# Implement all pending improvement plans

## Context

15 not-started child plans produced by the skill-auditor and mcp-server-auditor sessions. All edits are additive — no deletions, no architectural changes. Each child plan's `## Notes` section contains the exact text or code to add; use those as the authoritative source for each change. Commit after each logical group.

## Todos

- [x] Update `mcp-servers/assist-memory/README.md` — add session-start.sh auto-build/register callout after "Verify it works" section
- [x] Update `mcp-servers/assist-memory/src/smoke-test.ts` — add pagination test block (5 lessons, limit=2 pages)
- [x] Update `mcp-servers/assist-skill/src/smoke-test.ts` — add pagination test block (5 observations, limit=2 pages)
- [x] Update `skills/archive-plan/SKILL.md` — add related: surfacing sub-step to Step 7
- [x] Update `skills/assist-mcp-fallback/SKILL.md` and `skills/list-plans/SKILL.md` — add Capture Skill Observations closing step to each
- [x] Update `skills/audit-memory/SKILL.md` — add MCP fallback block after memory_list_lessons call in Step 2
- [x] Update `skills/implement-plan/SKILL.md` — expand description: frontmatter with additional trigger phrases
- [x] Update `skills/mcp-server-auditor/SKILL.md` — add filter prompt to Step 2 and fix Step 3 re-read wording
- [x] Update `skills/new-branch/SKILL.md`, `skills/review-plan/SKILL.md`, and `skills/split-plan/SKILL.md` — add Capture Lessons closing step to each
- [x] Update `skills/skill-auditor/SKILL.md` — add filter prompt to Step 2
- [x] Update `skills/skill-creator/SKILL.md` — make Step 6 activation check for session-start.sh before offering manual symlink
- [x] Update `skills/using-assist-memory/SKILL.md` — append ## Guidelines footer
- [x] Update `skills/using-assist-skill/SKILL.md` — append ## Guidelines footer
- [~] Commit all changes and mark all 15 child plans complete (set frontmatter status: complete)

## Notes

Each child plan's `## Notes` section has the authoritative text/code for that change. Read the relevant child plan before editing each file — don't rely on memory.

### Commit strategy
Group commits by domain:
1. MCP server changes: README + both smoke-tests together
2. Skill changes: batch as many as feasible per commit; at minimum one commit per logical group (closing steps, filter additions, footer additions)

### Child plan status updates
After completing each child plan's todo(s), update that plan file's frontmatter from `status: not-started` to `status: complete`.

### Smoke test note
The pagination test blocks go into `src/smoke-test.ts` in both MCP servers — they exercise the store layer's `list` + `count` methods, not the MCP tool handlers directly. The existing test structure uses `header()` + `assert()` helpers — match that style. The exact code for each is in the respective child plan's Notes.

### Closing step template (for skills missing it)
```markdown
## Step N — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.
```

### Capture Lessons template (for skills missing it)
The exact wording varies per skill — use the text from each child plan's Notes, which is tailored to that skill's domain (branching, plan decomposition, plan review, etc.).
