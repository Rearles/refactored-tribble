---
name: list-plans
description: Display a formatted status dashboard of all plans in .plans/. Shows each plan's status, progress (todos done/total), title, and created date. Use when the user asks to "list plans", "show plans", "plan status", "view all plans", "what plans are active", or wants an overview of all active, pending, or completed plans without opening each file individually.
---

# List Plans

Show a compact dashboard of every `.plan.md` file in `.plans/`, sorted by status priority.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Scan `.plans/`

1. Run `ls .plans/` and collect all `*.plan.md` files.
2. For each file, read:
   - `title` from frontmatter
   - `status` from frontmatter
   - `created` from frontmatter
   - Checkbox counts: `[x]` = done, `[~]` = in-progress, `[ ]` = not-started, `[!]` = blocked
3. Compute progress as `done / total` where `total` = all checkboxes.

If `.plans/` does not exist or is empty, output: "No plans found. Run `create-plan` to start one."

---

## Step 2 — Display Dashboard

Sort by status priority (in-progress → not-started → on-hold → complete → abandoned), then by `created` date descending within each group.

```
Plans in .plans/ (N total)

STATUS        PROGRESS  TITLE                                         CREATED
in-progress   3/10      <title>                                       YYYY-MM-DD
not-started   0/8       <title>                                       YYYY-MM-DD
on-hold       1/5       <title>                                       YYYY-MM-DD
complete      9/9       <title>                                       YYYY-MM-DD
abandoned     0/22      <title>                                       YYYY-MM-DD
```

Truncate titles to 45 characters with `…` if longer.

---

## Step 3 — Optional Filter

If the user's message contains one of the keywords below, parse it and apply the filter. Otherwise, display all plans:

| Keyword | Shows |
|---|---|
| `active` or `in-progress` or `pending` | `in-progress` and `not-started` plans only |
| `complete` or `done` or `finished` | `complete` plans only |
| `abandoned` or `on-hold` or `deferred` | `abandoned` and `on-hold` plans only |
| *(none of the above)* | All plans |

**Parsing:** Search the user's message for these keywords (case-insensitive) and apply the matching filter. Example: user message "show me my active plans" → parse `active` → display in-progress + not-started only.

---

## Step 4 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- Read each plan file once; do not re-read during display
- If a plan file has malformed frontmatter, show it with `status: unknown` and flag it
- Do not modify any plan file — this skill is read-only
