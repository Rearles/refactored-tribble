---
title: "Improve skill: review-plan"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: review-plan

## Context

Audit finding: assist-memory integration gap. The skill queries `memory_relevant_lessons` at the start but never offers to write back. Insights about plan quality, scoping mistakes, or structural patterns surfaced during review are lost after every run.

Affected file: `skills/review-plan/SKILL.md`

## Todos

- [ ] Update `skills/review-plan/SKILL.md` — add Step 10 "Capture Lessons (using-assist-memory)" after the existing Step 9

## Notes

New step to append (currently 9 steps, so this becomes Step 10):

```markdown
## Step 10 — Capture Lessons (using-assist-memory)

If this review surfaced a reusable, non-obvious, durable insight about plan quality, scoping, or structure, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most reviews produce nothing worth saving — silent restraint is correct.
```
