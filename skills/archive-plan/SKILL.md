---
name: archive-plan
description: Mark a plan as abandoned. Records the reason, captures any partial insights to assist-memory, and commits the updated plan file. Use when a plan is cancelled, superseded, or will not be completed. Completes the plan lifecycle by providing a formal abandoned state beyond not-started/in-progress/complete.
---

# Archive Plan

Gracefully close a plan that will not be completed, preserving the reason and any partial learnings.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-06-01 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Identify the Plan

1. If the user names a specific plan or slug, use it directly.
2. Otherwise, list all `in-progress` and `not-started` plans and ask which to archive.
3. Read the full plan file.

Do not archive a `complete` plan — those are records of finished work, not candidates for abandonment. If the user tries, confirm their intent before proceeding.

---

## Step 2 — Query Assist Memory

> Memory query is Step 2 here (not Step 1) because the plan title — used as `task_description` — must be known first.

```
memory_relevant_lessons({
  task_description: "<plan title from frontmatter>"
})
```

Apply returned lessons. Call `memory_record_used({ id })` for any that influence this step.

---

## Step 3 — Collect the Reason

Ask the user:

```
Why is this plan being archived?
(The reason will be saved in the plan's Notes section.)
```

Wait for a response. Do not proceed with an empty reason — it would make the archive record useless.

---

## Step 4 — Update the Plan File

1. Set frontmatter `status` to `abandoned`
2. Append to the `## Notes` section:
   ```
   Archived <ISO date>. Reason: <user's reason>
   ```
3. If any todos are currently `[~]` (in-progress), note them as unfinished in the appended line:
   ```
   Archived <date>. Reason: <reason>. Unfinished: <list of [~] todo texts>
   ```
4. Save the file.

---

## Step 5 — Capture Partial Insights

If any todos were `[x]` (completed before archiving):

1. Ask: "Were any of the completed todos worth capturing as a lesson? (y/n)"
2. If yes, follow the **Lesson Capture Procedure** in the `using-assist-memory` skill for each insight the user identifies.
3. If no, proceed silently.

---

## Step 6 — Commit

```bash
git add .plans/<filename>
git commit -m "Archive plan: <title>"
```

---

## Step 7 — Report

1. Output the archive summary:
```
Archived: .plans/<filename>
Reason: <reason>
Lessons captured: <N or "none">
```

2. Read the `related:` frontmatter field of the archived plan. If any filenames are listed, include them in the report:
```
Related plans: <filename>, <filename>
Check whether these should also be archived.
```

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- Always require a reason — an empty archive record is not useful
- Do not delete the plan file; the abandoned record is part of the project history
- Do not archive `complete` plans without explicit user confirmation
- If the plan has `related:` sibling plans, note them in the output so the user can decide whether to archive those too
