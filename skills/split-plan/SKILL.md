---
name: split-plan
description: Split an oversized plan into two linked plans at a named split point. Use when a plan exceeds 15 todos, or when scope has grown such that it would be cleaner to separate into two coherent phases. Produces two new plan files, marks the original as abandoned, and wires related: links bidirectionally.
---

# Split Plan

Turn one oversized plan into two focused, linked plans at a natural boundary.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Identify the Plan to Split

1. If the user names a specific plan or slug, use it directly.
2. Otherwise, list plans with more than 15 todos and ask which to split.
3. Read the full plan file.

---

## Step 2 — Query Assist Memory

> Memory query is Step 2 here (not Step 1) because the plan title — used as `task_description` — must be known first.

```
memory_relevant_lessons({
  task_description: "split oversized plan: <plan title>"
})
```

Apply returned lessons. Call `memory_record_used({ id })` for any that influence this step.

---

## Step 3 — Choose the Split Point

Display the plan's numbered todo list and ask:

```
Which todo number should be the last todo in Part A?
(Part A = todos 1 to N; Part B = todos N+1 to end)

Good split points are natural domain or dependency boundaries,
not arbitrary line counts. Part A should be completable without
Part B, and Part B should benefit from Part A being done first.
```

Wait for the user's answer. If the chosen split point violates the dependency rule (a todo in Part B is a prerequisite for a todo in Part A), flag it and suggest a better split point.

---

## Step 4 — Name the Two Plans

Suggest titles:
- Part A: `<original title> — part 1`
- Part B: `<original title> — part 2`

Ask the user to confirm or adjust both titles before generating slugs.

---

## Step 5 — Generate Plan Files

1. Generate slugs and hashes for Part A and Part B using separate commands to ensure uniqueness:
   ```bash
   HASH_A=$(echo "$(date +%s)$$A" | shasum -a 256 | cut -c1-8)
   HASH_B=$(echo "$(date +%s)$$B" | shasum -a 256 | cut -c1-8)
   ```
   This ensures each part gets a distinct hash even if split is run in quick succession.
2. Create `.plans/<slug-a>_<hash-a>.plan.md` with:
   - todos 1 through split-point from the original
   - `related:` pointing to Part B and the original
   - `status: not-started`
   - A `## Notes` section copying the original's context and notes, plus: "Split from `<original filename>`. Part 1 of 2."
3. Create `.plans/<slug-b>_<hash-b>.plan.md` with:
   - todos split-point+1 through end from the original
   - `related:` pointing to Part A and the original
   - `status: not-started`
   - A `## Notes` section: "Split from `<original filename>`. Part 2 of 2. Start after Part A (`<slug-a>`) is complete."
4. Update the original plan:
   - Set `status: abandoned`
   - Append to `## Notes`: "Split <date> into Part A (`<slug-a>_<hash-a>.plan.md`) and Part B (`<slug-b>_<hash-b>.plan.md`). Use those plans instead."
   - Update `related:` to include both child plan filenames.

---

## Step 6 — Commit

```bash
git add .plans/
git commit -m "Split plan: <original title> into Part A and Part B"
```

---

## Step 7 — Report

```
Split complete.
Original: .plans/<original> → abandoned
Part A:   .plans/<slug-a>_<hash-a>.plan.md  (N todos)
Part B:   .plans/<slug-b>_<hash-b>.plan.md  (M todos)

Run implement-plan on Part A to start.
```

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Step 9 — Capture Lessons (using-assist-memory)

If this split surfaced a reusable, non-obvious, durable insight about plan decomposition or split-point selection, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most runs produce nothing worth saving — silent restraint is correct.

---

## Guidelines

- The split point should be a natural domain boundary, not an arbitrary line count (see `using-assist-memory` lesson on this)
- Part A must be completable without Part B
- Part B should benefit from Part A being done first — conventions, dependencies, or shared state
- Preserve all context from the original plan in both child plans' Notes sections
- Never discard todo text during a split — if a todo is ambiguous which part it belongs to, put it in Part A and note it
