---
title: "Improve skill: split-plan"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: split-plan

## Context

Audit finding: assist-memory integration gap. The skill queries `memory_relevant_lessons` at the start but never offers to write back. Insights about split-point selection or child-plan naming conventions go uncaptured after every run.

Affected file: `skills/split-plan/SKILL.md`

## Todos

- [ ] Update `skills/split-plan/SKILL.md` — add Step 9 "Capture Lessons (using-assist-memory)" after the existing Step 8

## Notes

New step to append (currently 8 steps, so this becomes Step 9):

```markdown
## Step 9 — Capture Lessons (using-assist-memory)

If this split surfaced a reusable, non-obvious, durable insight about plan decomposition or split-point selection, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most runs produce nothing worth saving — silent restraint is correct.
```
