---
title: "Improve skill: using-assist-skill"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: using-assist-skill

## Context

Audit finding: house style gap. The skill is the canonical reference for skill observation capture and is invoked by every skill's closing step, yet it lacks a `## Guidelines` footer. Key constraints (search-before-capture, prefer-update, quality bar, record-usage) exist inline in steps but not as a consolidated, scannable reference.

Affected file: `skills/using-assist-skill/SKILL.md`

## Todos

- [ ] Update `skills/using-assist-skill/SKILL.md` — append `## Guidelines` section at the end of the file

## Notes

Guidelines section to append:

```markdown
## Guidelines

- Always search before capturing — `skill_search_observations` first, then prefer `skill_update_observation` over `skill_capture_observation`
- The bar for capture is high: actionable, durable observations about the skill itself — not about the work done during the run
- Silent restraint is correct. Most skill runs produce nothing worth capturing.
- Record usage with `skill_record_used` for every observation that shapes a decision, not just ones you quote directly
```
