---
title: "Improve skill: using-assist-memory"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: using-assist-memory

## Context

Audit finding: house style gap. The skill is the canonical reference for lesson capture and is invoked by nearly every other skill, yet it lacks a `## Guidelines` footer. The key constraints (search-before-add, prefer-update, silent restraint, record-usage) exist inline in steps but not as a consolidated, scannable reference.

Affected file: `skills/using-assist-memory/SKILL.md`

## Todos

- [ ] Update `skills/using-assist-memory/SKILL.md` — append `## Guidelines` section at the end of the file

## Notes

Guidelines section to append:

```markdown
## Guidelines

- Always search before adding — `memory_search_lessons` first, then prefer `memory_update_lesson` over `memory_add_lesson`
- The bar for capture is high: reusable, non-obvious, durable insights only — not task-specific observations
- Silent restraint is correct. Most tasks produce nothing worth capturing.
- Record usage with `memory_record_used` for every lesson that shapes a decision, not just ones you quote directly
```
