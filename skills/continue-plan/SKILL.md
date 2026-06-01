---
name: continue-plan
description: Resume an in-progress or not-started implementation plan from .plans/. Displays remaining todos, picks up from the first incomplete step, and updates the plan file to track progress. Use when returning to a paused task or checking what remains on an active plan.
---

# Continue Plan

Resume work on an existing `.plan.md` file, picking up from the first incomplete todo and keeping the file in sync as progress is made.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-06-01 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Find the Active Plan

1. Run `ls .plans/` and read the frontmatter `status` and all checkbox states from each file.
   - If a plan has `status: not-started` but contains any `[x]` todos, flag the inconsistency: "Plan `<filename>` has status `not-started` but some todos are marked done. Confirm the correct status before resuming." Ask the user to set it to `in-progress` or `complete` as appropriate.
2. **One `in-progress` plan** → open it automatically.
3. **Multiple `in-progress` plans** → list them and ask the user which to resume. Show for each: filename, title, progress (X/N todos done), and created date.
4. **No `in-progress` plans** → list `not-started` plans and ask which to begin.
5. **No `in-progress` or `not-started` plans** (all are `complete`, `on-hold`, or `abandoned`) → display "Nothing to resume." with a list of existing plans and their statuses, then suggest running `create-plan` for new work.
6. If the user named a specific plan or slug, use that directly.

---

## Step 2 — Query Assist Memory

> Memory query is Step 2 here (not Step 1) because the plan title — used as `task_description` — must be known first. The effect is the same as in `create-plan`: memory is consulted before any work begins.

Before resuming any work, call:

```
memory_relevant_lessons({
  task_description: "<plan title from frontmatter>"
})
```

Apply returned lessons to your approach. Call `memory_record_used({ id })` for any lesson that changes what you do. Do not recite lessons to the user — just apply them.

---

## Step 3 — Pre-flight Check

Validate that the plan has the required structural todos for its type before resuming:

| Plan type | Required todos |
|---|---|
| `bugfix` | At least one `Reproduce` todo AND one `Test` (regression) todo |
| `migration` | At least one `Rollback` or `Undo` todo |
| `refactor` | At least one `Verify` or `Test` todo |
| `feature` | At least one `Test` todo |

If a required todo is missing, flag it and ask the user to add it before resuming.

---

## Step 4 — Display Status

Show a compact status summary before touching any code:

```
Plan: .plans/<filename>
Type: <type>
Progress: X/N complete
Branch: <current git branch> (suggestion: <type>/<slug> if not already on one)

[x] <completed todo>
[~] <in-progress todo, if any>
[ ] <next todo>  ← resuming here
[ ] <remaining>
```

If the current branch doesn't match the `<type>/<slug>` pattern, note it — but do not force a branch switch; the user decides.

---

## Step 5 — Execute from Next Todo

Pick up at the first `[ ]` (or resume the current `[~]`) todo. For each step:

1. Flip checkbox to `[~]`; if frontmatter `status` is not already `in-progress`, update it now; save the file
2. Execute only what the todo specifies — do not touch files or symbols outside its scope
3. Flip to `[x]` when done; flip to `[!]` if blocked (add a brief inline note on the same line)
4. Commit after each completed todo using the todo text as the commit message subject (truncate to 72 chars if needed; put the full text in the commit body)
5. After each commit, display the current plan status:
   ```
   Plan: .plans/<filename>
   Type: <type>
   Progress: X/N complete

   [x] <completed todo>
   ...
   [ ] <next todo>  ← up next
   [ ] <remaining todos>
   ```
   Show all todos — completed, in-progress, and remaining — so the user can see the full picture at a glance.

If a todo is ambiguous, pause and ask — do not guess and proceed.

---

## Step 6 — Capture Lessons (using-assist-memory)

When all todos reach `[x]`:

1. Update frontmatter `status` to `complete`
2. Follow the **Lesson Capture Procedure** in the `using-assist-memory` skill.

---

## Step 7 — Report Completion

```
Plan complete: .plans/<filename>
Todos: N/N done
Commits: N
Lessons recorded: <N or "none — nothing durable to capture">
```

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work* (Step 6), ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- The plan file is the source of truth — keep checkboxes and `status` in sync at every step
- Never modify code outside the scope of the current todo
- On a `[!]` block you cannot resolve, report it using this format and stop; do not skip ahead:
  ```
  Blocked: .plans/<filename>
  Todo:    <blocked todo text>
  Reason:  <why it cannot proceed>
  Suggested next steps:
    - <e.g. open a GitHub issue and link it here>
    - <e.g. modify the todo's scope to unblock>
    - <e.g. ask the user for a decision>
  ```
- For `migration` plans: confirm a rollback todo exists before starting
- For `bugfix` plans: confirm a repro todo and a regression-test todo exist before starting
