---
name: skill-auditor
description: Systematically reviews every skill in the `skills/` directory for improvements and optimizations, presents findings one at a time for user approval, and creates an implementation plan for each skill with approved changes. Use when the user asks to "audit skills", "review skills for improvements", "optimize my skills", "audit the skill suite", "find improvements to skills", or wants a systematic quality review of the skill library.
---

# Skill Auditor

Review every skill in `skills/` against a quality checklist, surface findings one improvement at a time for approval, and produce a `create-plan` plan for each skill that has approved changes.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context

Query both stores before reading any skill files:

```
memory_relevant_lessons({
  task_description: "auditing and improving Claude skills for quality and completeness"
})
```

```
skill_relevant_observations({
  skill_name: "skill-auditor"
})
```

Apply any returned lessons or observations — prior audits may have already captured findings about specific skills. Call `memory_record_used({ id })` and `skill_record_used({ id })` for each that shapes decisions.

If the MCP tools aren't available in this session, route through the fallback:
```bash
node scripts/mcp-call.mjs assist-memory memory_relevant_lessons '{"task_description":"auditing Claude skills"}'
node scripts/mcp-call.mjs assist-skill skill_relevant_observations '{"skill_name":"skill-auditor"}'
```

---

## Step 2 — Discover All Skills

1. List every subdirectory under `skills/` — each is one skill.
2. Read the `SKILL.md` for every skill upfront (batch the reads).
3. Sort the audit order: **alphabetical, with `skill-auditor` placed last** so the skill audits itself at the end (after reviewing all other skills, skill-auditor can then apply the quality checklist to itself with full context).
4. Present the audit plan and wait for confirmation:

```
I'll audit N skills in this order:
  1. archive-plan
  2. assist-mcp-fallback
  3. ...
  N. skill-auditor

Ready to start? [yes / no]
```

Then ask:
"Audit all N skills, or specific ones? [all / list names]"

- If the user responds `all`, proceed with the full list.
- If the user names specific skills, restrict the audit order to those skills only — still placing `skill-auditor` last if it is included.

Do not begin auditing until the user confirms.

---

## Step 3 — Audit Each Skill

For each skill in the confirmed order, re-read its `SKILL.md` (it was read in Step 2, but re-read to ensure freshness), then evaluate it against this eight-point quality checklist:

| Check | Question to ask |
|-------|----------------|
| **Trigger completeness** | Does the `description:` frontmatter include enough trigger phrases for Claude to invoke it at the right moments? Any obvious triggers missing? |
| **Step clarity** | Are steps imperative and specific? Could any step be misinterpreted or require guesswork to execute? |
| **Missing cases** | Are there scenarios the skill should handle but doesn't? Edge cases? Failure modes? |
| **Dead weight** | Are there steps that add overhead without producing value? |
| **assist-memory integration** | Does it query `memory_relevant_lessons` at the start and offer a capture step at the end? |
| **assist-skill integration** | Does it have a closing "Capture Skill Observations (using-assist-skill)" step? |
| **House style** | Metadata table present? `---` separators between steps? `## Guidelines` footer? |
| **Redundancy** | Does it duplicate guidance already encoded in another skill, when a reference would suffice? |

Produce a prioritized list of findings — most impactful first. Each finding must be:
- **Specific:** names the exact step, field, or section at issue
- **Actionable:** describes a concrete change, not just a complaint
- **Justified:** explains why it matters to usability or quality

Discard any finding that is purely stylistic with no functional impact.

---

## Step 4 — Present Findings One at a Time

After completing the audit of a skill, present its findings **one per message** in priority order. Use this exact format:

```
Skill: <skill-name>
Finding N of M for this skill

Issue: <what is wrong or suboptimal — be specific>
Why it matters: <impact on usability, correctness, or skill quality>
Suggested change: <concrete, actionable improvement — quote or rewrite the affected text if helpful>

Approve this change? [yes / no / skip-skill]
```

**Wait for the user's response before presenting the next finding.**

- `yes` — mark approved, move to next finding for this skill
- `no` — mark rejected, move to next finding for this skill
- `skip-skill` — discard all remaining findings for this skill, move to the next skill in the audit order

If a skill has zero findings after auditing (it's already excellent), say so and move directly to the next skill without prompting.

---

## Step 5 — Create Plans for Approved Changes

After all findings for a skill have been presented and responded to:

- If the skill had **one or more approved changes**: invoke the `create-plan` skill immediately, before moving to the next skill. Consolidate all approved changes for that skill into a single plan with the title:
  ```
  Improve skill: <skill-name>
  ```
  The plan's Context section should summarize which checklist dimensions were flagged. Each todo should correspond to one approved finding.

- If the skill had **no approved changes**: skip to the next skill silently.

Do this per-skill in real time — do not batch all plans at the end.

---

## Step 6 — Audit Summary

After all skills have been reviewed, present a summary:

```
Audit complete.

Skills reviewed:               N
Skills with approved changes:  N
Plans created:
  - .plans/<filename>  (improve skill: <name>)
  - ...
Findings rejected or skipped:  N
```

---

## Step 7 — Capture Lessons

If the audit surfaced a **reusable, non-obvious, durable** insight about what makes skills high-quality — a pattern that good skills follow, a recurring anti-pattern, a structural rule — record it via the Lesson Capture Procedure in `using-assist-memory`:

1. `memory_search_lessons({ query: "<3–5 content words from the insight>" })` — search first to dedup
2. Existing overlap → `memory_update_lesson` (preferred)
3. Nothing similar → `memory_add_lesson`

Most audits produce nothing worth saving beyond what's already in the checklist. Silent restraint is correct.

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any authoring lesson, ask whether **skill-auditor itself** surfaced something worth improving — a check the quality checklist missed, friction in the one-at-a-time flow, an edge case not handled. If it clears the `using-assist-skill` bar (actionable, durable, about the skill not the work), record it:

1. `skill_search_observations({ query: "<3–5 words from the idea>" })` — search first to dedup
2. Existing overlap → `skill_update_observation` (preferred)
3. Nothing similar → `skill_capture_observation`

---

## Guidelines

- **Audit skill-auditor last.** Placing it last lets it apply the full checklist retrospectively to itself with the benefit of having just audited all other skills.
- **One finding per message, always wait.** Never batch findings in a single message — the whole point is deliberate, per-change approval. Do not present finding N+1 until the user has responded to finding N.
- **Create the plan immediately after each skill**, not at the end. This keeps plan creation linked to its skill while context is fresh, and lets the user start implementing before the audit finishes.
- **Zero findings is a valid and good outcome.** Do not manufacture findings to look thorough. If a skill is already excellent, say so.
- **Findings must be specific and actionable.** "Could be improved" is not a finding. "Step 3 uses 'appropriately' without defining what appropriate means — replace with the concrete rule" is a finding.
- **Prioritize findings within a skill by impact.** Present the highest-impact change first; if the user skip-skills after one approval, they got the most valuable change.
- **Don't flag pure style.** A finding that wouldn't change how the skill behaves or how reliably Claude invokes it is not worth a plan.
