---
name: implement-plan
description: Execute implementation plans from .plans/ directory, working through todos step by step and updating the plan file to track progress. Use when the user says 'implement', 'execute', 'start working on', 'begin', 'run this plan', 'let's do this plan', 'pick up this plan', or otherwise wants to start turning a `.plan.md` file into code. Integrates with using-assist-memory to consult lessons before starting and capture durable insights after completing.
---

# Implement Plan

Load a not-started `.plan.md` and execute its todos in order, keeping the file in sync as the source of truth for progress.

## Metadata

| Field | Value |
|---|---|
| Version | 1.3 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Select the Plan

1. If the user names a plan or slug, locate it in `.plans/`.
2. Otherwise run `ls .plans/` and filter to `not-started` plans:
   - Exactly one → open it automatically
   - Multiple → list them and ask the user which to start
3. Read the full plan file before proceeding.
4. **Check plan status:** If the plan's frontmatter `status` is `in-progress` or `complete`, stop:
   ```
   Plan .plans/<filename> is already <status>.
   To resume an in-progress plan, use the continue-plan skill.
   To restart a complete plan, change its status to "not-started" and try again.
   ```

> To resume an **in-progress** plan, use the `continue-plan` skill instead.

---

## Step 2 — Query Assist Memory

> Memory query is Step 2 here (not Step 1) because the plan title — used as `task_description` — must be known first. The effect is the same as in `create-plan`: memory is consulted before any work begins.

Before writing any code, call:

```
memory_relevant_lessons({
  task_description: "<plan title from frontmatter>"
})
```

Apply returned lessons to your approach. Call `memory_record_used({ id })` for each lesson that shapes a decision. Do not recite lessons to the user — just apply them.

---

## Step 3 — Pre-flight Check

Validate that the plan has the required structural todos for its type. Match by **intent**, not by keyword — a todo whose purpose is to reproduce the bug counts even if it doesn't say "Reproduce":

| Plan type | Required todo purpose |
|---|---|
| `bugfix` | One todo whose purpose is to **reproduce** the bug (e.g. add a failing test, write a repro script) AND one whose purpose is a **regression test** (e.g. "confirm fix holds", "add regression coverage") |
| `migration` | One todo whose purpose is to **roll back or undo** the migration |
| `refactor` | One todo whose purpose is to **verify behaviour is unchanged** (tests green) |
| `feature` | One todo whose purpose is to **test the new behaviour** |

If a required-purpose todo is missing, flag it and ask the user to add it before proceeding.

**Environment check:** Before presenting the pre-flight summary, verify the working tree is clean (`git status`) and, if tests exist, that they pass. If the baseline is already broken, stop with a `[!]` note — proceeding would mask regressions from the plan's changes.

Present a pre-flight summary and wait for confirmation:

```
Plan: .plans/<filename>
Type: <type>
Steps: N
Branch suggestion: <type>/<slug>

Ready to implement?
```

If confirmed: create the suggested branch now (`git checkout -b <type>/<slug>`) unless the user explicitly says to use the current branch. If the suggested branch already exists, ask whether to switch to it or continue on the current branch.

If the user says **no**: ask whether to `[adjust]` the plan (modify steps) or `[abort]` (leave the plan as `not-started` and stop).

---

## Step 4 — Execute Todos

Work through each `[ ]` todo in order:

1. Flip checkbox to `[~]`, update frontmatter `status` to `in-progress`, save the file
2. Execute only what the todo specifies — do not touch files or symbols outside its scope
3. **If tests exist, run them now before committing.** If any test fails, stop and explain which tests broke and why (show the failure output). Ask the user how they want to proceed:
   ```
   Tests are failing:
   [failures shown here]
   
   How would you like to fix this?
   [explain / fix-code / revert-todo / adjust-plan]
   ```
   Do not commit until tests pass.
4. Flip to `[x]` when done and tests pass; flip to `[!]` if blocked (add a brief inline note on the same line)
5. Commit after each completed todo using the todo text as the commit message subject (truncate to 72 chars if needed; include the full text in the commit body)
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

**Rules during execution:**
- Do not skip or reorder todos without asking
- Do not implement beyond the current todo's scope
- If a todo is ambiguous, pause and ask — do not guess
- On a `[!]` block you cannot resolve: report it and stop; do not skip ahead
- If execution reveals a todo needs to be split (scope is larger than expected): stop, mark it `[!]` with a note explaining the split needed, use `create-plan` to define the missing sub-todos as a new linked plan, then ask the user how to proceed

---

## Step 5 — Capture Lessons (using-assist-memory)

After the final `[x]`, before reporting completion:

1. Update frontmatter `status` to `complete`
2. Follow the **Lesson Capture Procedure** in the `using-assist-memory` skill.

---

## Step 6 — Report Completion

```
Plan complete: .plans/<filename>
Todos: N/N done
Commits: N
Lessons recorded: <N or "none — nothing durable to capture">
```

---

## Step 7 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work* (Step 5), ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- The plan file is the source of truth — keep it in sync after every todo
- Never modify code outside the scope of the current todo
- Commit after each todo so the git log mirrors the plan steps
- One todo at a time; do not batch or parallelize steps without explicit user instruction
- If a committed todo breaks existing tests: run `git revert HEAD`, mark the todo `[!]` with a note describing the regression, and stop. Do not proceed to the next todo with a broken baseline.
