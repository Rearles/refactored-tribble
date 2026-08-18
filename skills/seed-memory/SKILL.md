---
name: seed-memory
description: Bootstrap an empty or sparse assist-memory store with a curated set of starter lessons. Guides the user through four lesson categories to prime the retrieval loop. Use when setting up assist-memory for the first time, or when the store has fewer than 5 lessons and retrievals are returning nothing useful.
---

# Seed Memory

Walk through starter lesson categories to build an initial assist-memory store that will return useful results from day one.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Check Store State

Call `memory_list_lessons` to count existing lessons.

- **0 lessons:** Proceed — this is the bootstrapping scenario.
- **1–4 lessons:** Confirm: "Your store has only N lessons. Add more starter lessons? (y/n)"
- **5+ lessons:** "Your store already has N lessons. Run `audit-memory` to review quality instead of seeding. Continue anyway? (y/n)"

---

## Step 2 — Explain the Goal

Present briefly:

```
Seeding assist-memory with starter lessons so retrievals return useful results
from your first real task. We'll walk through 4 categories — skip any that
don't apply to your work.
```

---

## Step 3 — Walk Through Categories

For each category below, present the category name and a model example, then ask:
"Do you have a similar insight for your work? If yes, describe it. If no, skip."

Write approved lessons using `memory_add_lesson`. Use the user's description as the `content`; infer `applies_when` and `tags` from context.

**Quality gate:** Before adding, validate against the lesson bar: "Does this lesson meet all three criteria — Reusable (helps a different future task), Non-obvious (saves real trial-and-error), Durable (will be true next month)? If unsure, refine it or skip." Ask the user to confirm before saving.

### Category 1: Workflow and Task Sequencing

**Model example:**
> *"When a task touches 3+ files in the same area, read them all upfront in one batch before making any edits. This avoids edits that have to be redone once you see the next file."*
>
> applies_when: "starting a task that touches 3+ files in the same area of the codebase"

Prompt: "Do you have a lesson about how to sequence or structure your work?"

### Category 2: Debugging and Diagnosis

**Model example:**
> *"'Build failed' is not a diagnosis. Read the actual error message — the root cause is almost always in the first error, not the cascade of errors that follow."*
>
> applies_when: "a build or test run fails and you're tempted to start changing things"

Prompt: "Do you have a lesson about how to approach debugging or diagnosing failures?"

### Category 3: Refactoring and Code Changes

**Model example:**
> *"When refactoring code shared by multiple callers, identify all callers first. Change the leaf nodes before the shared code — this avoids broken intermediate states."*
>
> applies_when: "starting a refactor that touches shared code or utilities"

Prompt: "Do you have a lesson about making large code changes safely?"

### Category 4: Project-Specific Conventions

**Model example:**
> *"This project uses X pattern for Y. Don't introduce Z pattern even if it seems cleaner — the inconsistency costs more than the cleanup."*
>
> applies_when: "adding or modifying [specific feature area]"

Prompt: "Is there a project-specific convention that would be non-obvious to someone new to this codebase?"

---

## Step 4 — Report

```
Seeding complete.
Lessons added: N
Store total: N

Run memory_relevant_lessons at the start of your next task to see them in action.
```

---

## Step 5 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- Do not add lessons the user didn't approve — every lesson here should be the user's own insight
- Enforce the quality bar from `using-assist-memory`: **reusable**, **non-obvious**, **durable**
- If the user's description is vague, ask a clarifying question before writing the lesson — a vague lesson is worse than no lesson
- Skip categories the user has no insight for — an empty category is fine
- Do not re-add lessons that already exist; run `memory_search_lessons` before `memory_add_lesson` for each one
