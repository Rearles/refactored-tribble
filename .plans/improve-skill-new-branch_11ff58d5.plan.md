---
title: "Improve skill: new-branch"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: new-branch

## Context

Audit finding: assist-memory integration gap. The skill queries `memory_relevant_lessons` at the start but never offers to write back. The consult-then-capture loop is half-implemented — durable insights about branching conventions or gotchas go uncaptured.

Affected file: `skills/new-branch/SKILL.md`

## Todos

- [ ] Update `skills/new-branch/SKILL.md` — add Step 6 "Capture Lessons (using-assist-memory)" after the existing Step 5

## Notes

New step to append (currently 5 steps, so this becomes Step 6):

```markdown
## Step 6 — Capture Lessons (using-assist-memory)

If this run surfaced a reusable, non-obvious, durable insight about branching workflows or naming conventions, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most runs produce nothing worth saving — silent restraint is correct.
```
