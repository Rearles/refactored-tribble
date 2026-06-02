---
title: "Improve skill: assist-mcp-fallback"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: assist-mcp-fallback

## Context

Audit finding: assist-skill integration gap. The skill has no closing "Capture Skill Observations (using-assist-skill)" step, so observations about the skill itself never enter the backlog.

Affected file: `skills/assist-mcp-fallback/SKILL.md`

## Todos

- [ ] Update `skills/assist-mcp-fallback/SKILL.md` — add Step 3 "Capture Skill Observations (using-assist-skill)" after the existing Step 2

## Notes

New step to append (renumber as needed to follow the last existing step):

```markdown
## Step 3 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.
```
