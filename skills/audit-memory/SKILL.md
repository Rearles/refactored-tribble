---
name: audit-memory
description: Review the assist-* MCP data stores — assist-memory lessons, assist-project facts, and assist-skill observations — for zero-use, stale, or duplicate entries and prune or update them. Audit all stores or a specific subset. Use periodically (every few weeks, or after a major project phase) to keep the stores sharp and signal-rich. Surfaces zero-referenced entries first where a usage counter exists. Use when the user says "audit memory", "audit the stores", "prune lessons/facts/observations", "clean up assist stores", or wants a quality sweep of the assist-* data stores.
---

# Audit Memory

Review the assist-memory store and prune low-quality or redundant lessons to maintain a high signal-to-noise ratio.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-06-01 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Load the Store

Call `memory_list_lessons` to retrieve all lessons. Report the store state:

```
assist-memory store: N lessons total
```

If the MCP tools aren't available in this session, route through the fallback:
```bash
node scripts/mcp-call.mjs assist-memory memory_list_lessons '{}'
```

If the store is empty, output "Nothing to audit." and stop.

---

## Step 2 — Surface Zero-Use Lessons

Filter to lessons where `times_referenced == 0`. These are primary pruning candidates — they've never helped anyone.

For each zero-use lesson, show:
```
[ZERO USE] <title>
  applies_when: <applies_when>
  Added: <created_at>
  Content preview: <first 100 chars of content>

  Action: [keep] [update] [delete]
```

Process responses:
- **keep** — leave unchanged; move on
- **update** — prompt for the specific change, then call `memory_update_lesson`
- **delete** — call `memory_delete_lesson`

If there are more than 10 zero-use lessons, batch-show them 5 at a time and ask "Continue reviewing? (y/n)" between batches.

---

## Step 3 — Surface Old Lessons

Filter to lessons older than 90 days (using `updated_at`). Show a count:
```
N lessons haven't been updated in 90+ days.
Review them for stale content? (y/n)
```

If yes, for each old lesson show the same `[AGED]` review format from Step 2. Focus on lessons with time-sensitive content (version numbers, API names, deprecated patterns).

---

## Step 4 — Find Near-Duplicates

For each lesson, run:
```
memory_search_lessons({ query: "<lesson title>" })
```
Identify pairs where two lessons have highly similar `applies_when` fields or content.

For each suspected duplicate pair:
```
[POSSIBLE DUPLICATE]
A: <title A> (id: <id>)
   applies_when: <applies_when A>
B: <title B> (id: <id>)
   applies_when: <applies_when B>

Action: [merge into A] [merge into B] [keep both] [delete A] [delete B]
```

- **merge into A/B** — update the kept lesson to incorporate the other's unique content, then delete the other
- **keep both** — leave both unchanged
- **delete A/B** — call `memory_delete_lesson`

---

## Step 5 — Report

```
Audit complete.
Lessons reviewed: N
  Deleted: N
  Updated: N
  Kept:    N
Store total: N (was N before audit)
```

---

## Step 6 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- Never delete without explicit user confirmation for each lesson — this is destructive
- Prefer `memory_update_lesson` over delete when the lesson has the right idea but poor expression
- The goal is a store of 20–60 sharp lessons, not an encyclopaedia; ruthless pruning is healthy
- If all lessons pass the quality bar, say so — a clean audit is a good outcome
- Do not add new lessons during an audit; capture any insights after the audit ends using the normal `using-assist-memory` capture procedure
