---
title: "Improve skill: list-plans"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: list-plans

## Context

Audit finding: assist-skill integration gap. The skill has no closing "Capture Skill Observations (using-assist-skill)" step (currently ends at Step 3). Observations about the skill itself never enter the backlog.

Affected file: `skills/list-plans/SKILL.md`

## Todos

- [ ] Update `skills/list-plans/SKILL.md` — add Step 4 "Capture Skill Observations (using-assist-skill)" after the existing Step 3

## Notes

New step to append:

```markdown
## Step 4 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.
```
