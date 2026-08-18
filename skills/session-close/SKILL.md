---
name: session-close
description: Run a closing checklist at the end of a work session: surface uncommitted changes, flag in-progress plans, and prompt the capture loops for lessons and skill observations. Use when the user says "wrap up", "close the session", "end of session", "session cleanup", "before I go", "close out", or wants to ensure nothing durable is lost before the context window closes or the session ends.
---

# Session Close

Run a closing checklist to end a session cleanly — uncommitted work surfaced, plans noted, and durable insights captured.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Check Uncommitted Work

```bash
git status --short
```

If the working tree is clean, note it and move on. If there are changes:

```
Uncommitted changes:
  M  <file>
  ...

Commit them now? [yes / skip]
```

On **yes**: ask for a commit message, stage the listed files, commit. If `git add` or `git commit` fails, report the error message and ask: "Proceed without committing? (yes / abort)" On **skip**: note them in the session summary.

---

## Step 2 — Review In-Progress Plans

Scan `.plans/` for any plan file where `status: in-progress` or any todo is marked `[~]`.

If found, show each:

```
In-progress: .plans/<filename>
  Next todo: <first [ ] or [~] todo text>
```

This is informational only — do not prompt to continue or modify plans. The user can resume with `continue-plan` in the next session.

If `.plans/` doesn't exist or no in-progress plans are found, note "No in-progress plans." and move on.

---

## Step 3 — Capture Lessons (using-assist-memory)

Ask: "Did this session surface anything reusable and durable for assist-memory? (y/n)"

- **yes** → follow the Lesson Capture Procedure in `using-assist-memory`: search first (`memory_search_lessons`), prefer `memory_update_lesson` over `memory_add_lesson`.
- **no / skip** → move on silently.

If the MCP tools aren't available, route through the fallback:
```bash
node scripts/mcp-call.mjs assist-memory memory_search_lessons '{"query":"<topic>"}'
```

---

## Step 4 — Capture Skill Observations (using-assist-skill)

Ask: "Did any skill show friction, a gap, or a good improvement idea this session? (y/n)"

- **yes** → follow the capture procedure in `using-assist-skill`: search first (`skill_search_observations`), prefer `skill_update_observation` over `skill_capture_observation`.
- **no / skip** → move on silently.

---

## Step 5 — Session Summary

```
Session closed.

Commits:             N
In-progress plans:   N
Lessons captured:    N  (or "none")
Observations noted:  N  (or "none")
Uncommitted:         <none> / <N files — not committed>
```

Count recent commits with: `git log --oneline --since="1 hour ago" | wc -l` (adjust the window if the session ran longer).

---

## Step 6 — Capture Skill Observations (using-assist-skill)

Ask whether **this skill itself** (session-close) surfaced something worth improving — a missing checklist item, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- This skill is read-mostly — the only writes are an optional commit (Step 1) and optional store captures (Steps 3–4)
- Never auto-commit without the user's confirmation — Step 1 always prompts first
- If the session was short and nothing is pending, say so briefly and stop — do not manufacture checklist items
- Steps 3 and 4 are gated prompts, not automatic captures — most sessions produce nothing worth recording
- Keep the summary concise; the user is closing out, not opening a new task
