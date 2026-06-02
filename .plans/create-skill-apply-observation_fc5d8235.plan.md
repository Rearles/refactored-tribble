---
title: "Create skill: apply-observation"
type: feature
created: "2026-06-02"
status: not-started
related: ["create-skill-triage-observations_b4801178.plan.md"]
---

# Create skill: apply-observation

## Context

Closing a skill improvement currently takes three steps: skill-auditor finds an issue → create-plan → implement-plan edits the file. For small, already-backlogged observations this is over-engineered. This skill takes a single open or planned observation from the assist-skill backlog, applies the described change directly to the target `SKILL.md`, and marks it done — a one-step shortcut for acting on backlog items. Affected file: `skills/apply-observation/SKILL.md` (new).

## Todos

- [ ] Create `skills/apply-observation/` with `SKILL.md` and `SETUP.md` using the standard skill templates
- [ ] Verify `SKILL.md` frontmatter: `name:` matches folder, `description:` includes trigger phrases, no `<placeholder>` tokens remain
- [ ] Commit `skills/apply-observation/`

## Notes

### Complete SKILL.md to create

```markdown
---
name: apply-observation
description: Apply a single open or planned observation from the assist-skill backlog directly to the target skill's SKILL.md, then mark it done. Use when the user says "apply this observation", "act on this backlog item", "ship this skill improvement", "apply obs <id>", or wants to close a specific observation without going through skill-auditor + create-plan + implement-plan. Best for small, targeted improvements where the change is already described in the observation's detail.
---

# Apply Observation

Apply one backlog observation to a skill's SKILL.md and close the loop.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-02 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Gather Context

\`\`\`
memory_relevant_lessons({
  task_description: "applying a skill observation to a SKILL.md file"
})
skill_relevant_observations({
  skill_name: "apply-observation"
})
\`\`\`

Apply returned results. Call `memory_record_used({ id })` and `skill_record_used({ id })` for any that shape decisions.

---

## Step 2 — Select Observation

If the user provides an observation ID, fetch it: `skill_get_observation({ id })`.

Otherwise ask: "Which skill? (name or [list])"

- **skill name** → `skill_list_observations({ skill_name: "<name>", status: "open" })` plus `{ status: "planned" }`, display each with ID, kind, and summary. Ask which to apply.
- **list** → show all skills that have open/planned observations and their counts (use `skill_search_observations` or `skill_list_observations` without skill_name filter), then ask for a skill name.

Confirm before proceeding:

\`\`\`
Applying to: skills/<skill_name>/SKILL.md
[<kind>] <summary>

Detail: <full detail>

Proceed? [yes / cancel]
\`\`\`

---

## Step 3 — Read the Target Skill

Read `skills/<skill_name>/SKILL.md`. If the file doesn't exist, stop and report — do not create a new skill via this path (use `skill-creator` instead).

---

## Step 4 — Apply the Change

Make only the edit described in the observation's `detail`. Guidelines:

- Do not refactor or improve beyond what the detail specifies
- If the detail is ambiguous about scope, ask one clarifying question before editing
- Increment the SKILL.md version metadata: minor version bump for additive changes, major for breaking changes

---

## Step 5 — Mark Done and Commit

1. `skill_set_status({ id, status: "done", note: "Applied directly via apply-observation skill" })`
2. Commit:
   \`\`\`bash
   git add skills/<skill_name>/SKILL.md
   git commit -m "Improve skill: <skill_name> — <observation summary (≤60 chars)>"
   \`\`\`
3. Report:
   \`\`\`
   Applied: obs <id> → skills/<skill_name>/SKILL.md
   Status: done
   Commit: <sha>
   \`\`\`

---

## Step 6 — Capture Skill Observations (using-assist-skill)

Ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- Scope is exactly one observation per run — if the user wants to apply several, run the skill once per observation or use `triage-observations` + `implement-plan` for batches
- Only act on `open` or `planned` observations — never re-apply `done` or `dismissed` ones
- If the change is large enough to benefit from a plan (touches multiple files, or restructures core steps), redirect to `skill-auditor` + `create-plan` + `implement-plan` instead
- If the target SKILL.md needs to be read for context alongside other skills, read them in Step 3
```

### SETUP.md

Use the standard SETUP.md template with `<name>` = `apply-observation`. The session-start.sh auto-symlinks all `skills/*/` — no manual symlink needed.
