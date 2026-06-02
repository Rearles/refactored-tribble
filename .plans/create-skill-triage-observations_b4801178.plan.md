---
title: "Create skill: triage-observations"
type: feature
created: "2026-06-02"
status: not-started
related: ["create-skill-apply-observation_fc5d8235.plan.md"]
---

# Create skill: triage-observations

## Context

The assist-skill backlog has no audit equivalent of `audit-memory`. As observations accumulate, stale, resolved, and duplicate entries clog the `open` view. This skill walks through the open backlog for one skill or all skills, prompting a disposition decision per observation — exactly the `audit-memory` loop but for observations. Affected file: `skills/triage-observations/SKILL.md` (new).

## Todos

- [ ] Create `skills/triage-observations/` with `SKILL.md` and `SETUP.md` using the standard skill templates
- [ ] Verify `SKILL.md` frontmatter: `name:` matches folder, `description:` includes trigger phrases, no `<placeholder>` tokens remain
- [ ] Commit `skills/triage-observations/`

## Notes

### Complete SKILL.md to create

```markdown
---
name: triage-observations
description: Walk through the assist-skill backlog for one skill or all skills, prompting a disposition decision for each open observation: mark planned, dismiss, update, or delete. Use when the open backlog feels stale, after implementing a batch of improvements and wanting to close those items out, or periodically to keep the list sharp. Mirrors the audit-memory loop but for skill observations. Invoke when the user says "triage observations", "clean up the skill backlog", "prune observations", "review open observations", or "what's in the skill backlog".
---

# Triage Observations

Walk through open skill observations and apply a disposition to each so the assist-skill backlog stays sharp and actionable.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-02 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Gather Context

Call both stores before loading any observations:

\`\`\`
memory_relevant_lessons({
  task_description: "triaging and pruning the assist-skill observation backlog"
})
\`\`\`

\`\`\`
skill_relevant_observations({
  skill_name: "triage-observations"
})
\`\`\`

Apply returned results. Call `memory_record_used({ id })` and `skill_record_used({ id })` for each that shapes decisions.

If the MCP tools aren't available in this session, route through the fallback:
\`\`\`bash
node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"triaging skill observations"}'
node scripts/mcp-call.mjs assist-skill skill_relevant_observations '{"skill_name":"triage-observations"}'
\`\`\`

---

## Step 2 — Select Scope

Ask:

\`\`\`
Triage which skill's observations?
[all]  or  [skill name]  or  [list]
\`\`\`

- `all` — work through open observations for every skill in backlog order (alphabetical by skill_name)
- a skill name — filter to that skill only
- `list` — call `skill_list_observations({ status: "open", limit: 50, offset: 0 })`, show a count per skill, then ask again

---

## Step 3 — Browse and Triage

Fetch open observations: `skill_list_observations({ status: "open", limit: 50, offset: 0 })`, filtered by `skill_name` if scoped.

For each observation, present:

\`\`\`
[<kind>]  <skill_name> — <summary>
Trigger: <trigger>
Detail:  <detail (first 200 chars, truncate with …)>

Action: [planned] [dismiss] [update] [delete] [skip]
\`\`\`

Wait for a response before moving to the next observation.

- **planned** — `skill_set_status({ id, status: "planned" })`; move on
- **dismiss** — ask "Reason? (optional)"; `skill_set_status({ id, status: "dismissed", note: "<reason>" })`; move on
- **update** — ask "What changes? (summary / detail / kind / tags)"; apply via `skill_update_observation`; keep status `open`; move on
- **delete** — confirm "This is junk, not just low-priority — delete it? [yes / no]"; on yes `skill_delete_observation({ id })`; move on
- **skip** — leave unchanged; move on

If there are more than 10 observations in scope, batch by 5 and ask "Continue? (y/n)" between batches.

---

## Step 4 — Report

\`\`\`
Triage complete.

Observations reviewed:  N
  Marked planned:       N
  Dismissed:            N
  Updated:              N
  Deleted:              N
  Skipped:              N
Open remaining:         N
\`\`\`

---

## Step 5 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the work, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- Never dismiss or delete without a prompt — both are permanent changes to the backlog
- `delete` is for junk entries (test captures, accidents); `dismiss` is for valid ideas consciously set aside
- `update` does NOT change the status — it refines content so future triage has better signal
- If scope is `all`, work in alphabetical skill order so the session is resumable at a predictable point
- Prefer `planned` over leaving high-quality observations `open` indefinitely — the backlog's job is to surface the best ideas for action
- If an observation's detail is too vague to act on, prefer `update` to sharpen it rather than `dismiss`
```

### SETUP.md

Use the standard SETUP.md template from `skills/skill-creator/SKILL.md` with `<name>` = `triage-observations`. The session-start.sh in this repo auto-symlinks all `skills/*/` into `~/.claude/skills/` on each session start — note this in Step 6 of skill-creator (or just note it in SETUP.md so the user knows no manual symlink is needed).
