---
name: using-assist-memory
description: Consults the assist-memory MCP server for relevant lessons before starting any non-trivial coding, planning, debugging, or refactoring task, and captures new lessons afterward when something reusable was learned. Use at the start of multi-step work to retrieve prior experience, and at meaningful checkpoints to record durable, reusable insights. Applies whenever a task could benefit from or contribute to accumulated knowledge.
---

# Using Assist Memory

## Metadata

| Field | Value |
|---|---|
| Version | 1.3 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

> **If the `memory_*` tools aren't callable in this session** (e.g. a web/remote session that didn't connect the project MCP servers), don't skip the loop — route the same calls through the `assist-mcp-fallback` skill's wrapper: `node scripts/mcp-call.mjs assist-memory <tool> '<jsonArgs>'`. Same tool names, same arguments, same store.

---

You have an `assist-memory` MCP server: a curated, growing playbook of reusable lessons from past work. This skill encodes two habits that work as a loop:

1. **Consult before you act** — look for relevant lessons before starting.
2. **Capture after you act** — record durable insights, but only when they clear the bar.

The value of this memory comes from **curation, not volume**. A store of 40 sharp, deduplicated lessons is worth more than 4,000 noisy ones. Treat every write as something a future task will have to read.

---

## Part 1 — Consult (before acting)

At the start of any non-trivial task, **before writing code, running commands, or committing to a plan**, call `memory_relevant_lessons`:

```
memory_relevant_lessons({
  task_description: "<one sentence describing what you're about to do>"
})
```

Do this for tasks that:
- Touch multiple files or have multiple steps
- Involve debugging, refactoring, migration, or planning
- Resemble something that has likely come up before
- Have a non-obvious "right way" vs "wrong way"

Skip it for trivial one-shots (a single-line edit, a factual lookup, casual chat).

**Then:**
- Read the returned lessons and let them shape your approach. Don't recite them at the user unless asked — just apply them.
- When a lesson actually changes what you do, call `memory_record_used({ id })`. This is how we learn which lessons pay rent and which are dead weight.
- If `memory_relevant_lessons` returns nothing: proceed as normal. Note the absence in your reasoning and continue — do not halt or ask the user. An empty result is expected on a fresh install or for tasks the system hasn't seen before.
- If a lesson is now wrong or clearly outdated, don't ignore it — update or delete it (see Part 2). A stale lesson left in place corrupts future retrievals.
- If a lesson recommends approach X but the current codebase consistently uses approach Y: treat Y as ground truth. Update the lesson to reflect current reality rather than following outdated advice. When updating lessons, scan for time-sensitive claims (API versions, deprecated commands, removed code) and update or remove them to keep lessons durable.

---

## Part 2 — Capture (after acting)

After completing a task, solving a non-obvious problem, or hitting a gotcha worth remembering, consider recording it. **But capture is gated by a bar, not automatic.**

### The capture bar

Only record something if you can answer **yes** to all three:

1. **Reusable** — would this help on a *different, future* task, not just this one?
2. **Non-obvious** — would a competent engineer *not* already know this, or would it save them real trial-and-error?
3. **Durable** — will it still be true next month? The monthly threshold filters out implementation-specific trivia (a function signature, a version number) while preserving structural insights (how to approach a class of problem). When updating an existing lesson, scan for time-sensitive claims — API versions, deprecated commands, or references to removed code — and update or remove them.

If any answer is no, **don't write a lesson.** Silent restraint is correct and expected. Most individual actions — a routine command, a successful build, a passing test, an ordinary thought step — produce nothing worth saving. That is normal.

> Explicitly: do NOT write a lesson after every command, every thought, or every step. Doing so destroys the signal-to-noise ratio that makes this memory useful. The goal is a robust knowledge base, and robustness comes from a high bar.

### Dedup discipline (this is what keeps the store robust)

**Before adding, always search first.** A new lesson that overlaps an existing one should *refine the existing one*, not duplicate it.

1. `memory_search_lessons({ query: "<the topic/insight>" })`
   - Use 3–5 content words from the insight's core claim. Avoid generic verbs (`fix`, `update`, `use`) — prefer the specific noun or concept (`sha256sum`, `branch creation`, `pre-flight`). A precise query prevents false negatives that lead to silent duplicates.
2. If a closely related lesson exists → `memory_update_lesson` to sharpen, extend, or correct it. Prefer this.
3. Only if nothing relevant exists → `memory_add_lesson`.

Updating beats adding almost every time. Duplicates are the main way a memory store rots.

### What a good lesson looks like

A lesson has four parts:

- **title** — short, scannable
- **content** — *what to do and why it matters*, in markdown
- **applies_when** — a specific trigger phrase (the field that drives retrieval)
- **tags** — 1–3, free-form

**Good lesson:**
> title: "Plan migration order before multi-file refactors"
> applies_when: "starting a refactor that changes 3+ interdependent files"
> content: "Sketch the change order first; go leaf-first (modules with no internal dependents). This avoids broken intermediate states where the project won't compile mid-refactor."
> tags: ["refactoring", "task-segmentation"]

**Bad lesson:** *"Be careful when refactoring."* — too vague to retrieve or act on.

**Good `applies_when`:** "debugging a test that fails intermittently"
**Bad `applies_when`:** "debugging" — matches everything, helps nothing.

### What never belongs here

- Codebase-specific facts ("the user_id is in the `accounts` table") → project-conventions, not lessons
- Language syntax or API docs → look it up
- Anything you'd find in seconds elsewhere

Lessons are for **judgment and process**, not reference material.

---

## The loop, in one picture

```
task starts
   └─ memory_relevant_lessons  ──► apply ──► memory_record_used (if used)
                                              │
work happens                                  │
   └─ learned something durable & non-obvious?
        ├─ no  ──► write nothing (the common case)
        └─ yes ──► memory_search_lessons
                     ├─ similar exists ──► memory_update_lesson  (preferred)
                     └─ nothing similar ─► memory_add_lesson
```

This is how the memory expands without rotting: every task reads from it, and only the durable, deduplicated insights flow back in.

---

## Lesson Capture Procedure (canonical)

Use this procedure at the end of any plan or multi-step task. Both `implement-plan` and `continue-plan` reference this section rather than duplicating it.

1. For each non-obvious, reusable insight from the work, apply the dedup rule:
   ```
   memory_search_lessons({ query: "<3–5 content words from the insight>" })
   ```
   - Existing overlap found → `memory_update_lesson` to sharpen or extend it (preferred)
   - Nothing similar → `memory_add_lesson`
2. Only capture if all three conditions are met: **Reusable**, **Non-obvious**, **Durable** (see capture bar above).
3. Most individual todos produce nothing worth saving. Silent restraint is correct and expected.

---

## Tool Reference

All available assist-memory MCP tools:

| Tool | Purpose |
|------|---------|
| `memory_relevant_lessons` | Find lessons relevant to a task description (use at task start) |
| `memory_record_used` | Increment use counter on a lesson you applied |
| `memory_search_lessons` | Full-text search across all lessons (use before adding to dedup) |
| `memory_add_lesson` | Store a new lesson (only after searching for duplicates) |
| `memory_update_lesson` | Update an existing lesson (preferred over adding a duplicate) |
| `memory_get_lesson` | Fetch a single lesson by ID |
| `memory_list_lessons` | List all lessons (useful for auditing the store) |
| `memory_delete_lesson` | Delete a lesson by ID |

---

## Guidelines

- Always search before adding — `memory_search_lessons` first, then prefer `memory_update_lesson` over `memory_add_lesson`
- The bar for capture is high: reusable, non-obvious, durable insights only — not task-specific observations
- Silent restraint is correct. Most tasks produce nothing worth capturing.
- Record usage with `memory_record_used` for every lesson that shapes a decision, not just ones you quote directly
