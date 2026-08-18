---
name: review-plan
description: Perform a deep pre-execution audit of a plan before running implement-plan. Goes beyond the structural pre-flight check to verify context accuracy, todo ordering, scope fit, and conflicts with other active plans. Use when resuming a stale plan, reviewing a plan written by someone else, or before starting a high-stakes implementation.
---

# Review Plan

Audit a plan for correctness, completeness, and scope fit before execution begins.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Identify the Plan

1. If the user names a specific plan or slug, use it directly.
2. Otherwise list `not-started` and `in-progress` plans and ask which to review.
3. Read the full plan file. If the plan doesn't exist or its frontmatter is malformed YAML, stop with a clear error: "Plan `.plans/<filename>` not found or invalid YAML frontmatter — cannot proceed."

---

## Step 2 — Query Assist Memory

> Memory query is Step 2 here (not Step 1) because the plan title — used as `task_description` — must be known first.

```
memory_relevant_lessons({
  task_description: "<plan title from frontmatter>"
})
```

Apply returned lessons. Note any that are directly relevant to the plan's scope.

---

## Step 3 — Structural Check

Validate required todos for the plan type (same check as `implement-plan` pre-flight, intent-based):

| Plan type | Required todo purpose |
|---|---|
| `bugfix` | Reproduce the bug AND regression test |
| `migration` | Roll back or undo |
| `refactor` | Verify behaviour unchanged |
| `feature` | Test the new behaviour |

Flag any missing required todos.

---

## Step 4 — Context Accuracy Check

Read the `## Context` section and verify each claim:

1. **Goal** — is the stated goal still accurate, or has scope changed?
2. **File paths** — do the referenced files/modules still exist? (`ls` or `find` to confirm)
3. **Constraints** — are the listed constraints still valid? (e.g., a "forbidden approach" that's since been adopted)

Flag any stale or incorrect claims and suggest corrections.

---

## Step 5 — Todo Ordering Check

Walk through the todos in order and verify the dependency chain:

- Does each todo have everything it needs from prior todos?
- Are any todos in the wrong order (B assumes A is done but B comes first)?
- Are any todos ambiguous (scope unclear, no clear done-condition)?

Flag ordering issues and ambiguous todos with specific suggested fixes.

---

## Step 6 — Scope Fit Check

Count todos and estimate scope:

- **< 5 todos** — flag: may be too granular or missing steps
- **5–15 todos** — healthy range
- **> 15 todos** — flag: exceeds limit; suggest running `split-plan`

For any todos that seem oversized (could take more than one focused session), flag them individually.

---

## Step 7 — Conflict Check

List other `in-progress` plans from `.plans/`. For each:
- Do they touch the same files or modules as this plan?
- Could running them concurrently cause conflicts?

Flag any overlapping plans.

---

## Step 8 — Report and Recommend

```
Review: .plans/<filename>
Type: <type>  |  Todos: N  |  Status: <status>

Structural check:   PASS / FAIL — <details if fail>
Context accuracy:   PASS / ISSUES — <list if issues>
Todo ordering:      PASS / ISSUES — <list if issues>
Scope fit:          PASS / OVERSIZED / UNDERSIZED
Conflicts:          NONE / <list of conflicting plans>

Recommendation: [ready to implement] / [adjust first — see issues above]
```

If there are no issues: "Plan looks good. Run `implement-plan` to start."
If there are issues: list each one with a suggested fix, then ask "Adjust the plan now? (y/n)"

---

## Step 9 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Step 10 — Capture Lessons (using-assist-memory)

If this review surfaced a reusable, non-obvious, durable insight about plan quality, scoping, or structure, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most reviews produce nothing worth saving — silent restraint is correct.

---

## Guidelines

- This skill is read-only except when the user approves adjustments in Step 8
- A clean review is a good outcome — do not manufacture issues to seem thorough
- Flag real issues, not style preferences
- If the plan was written by `create-plan`, the structural check in Step 3 should usually pass — focus review effort on context accuracy and todo ordering
