---
name: audit-memory
description: Review the assist-* MCP data stores — assist-memory lessons, assist-project facts, and assist-skill observations — for zero-use, stale, or duplicate entries and prune or update them. Audit all stores or a specific subset. Use periodically (every few weeks, or after a major project phase) to keep the stores sharp and signal-rich. Surfaces zero-referenced entries first where a usage counter exists. Use when the user says "audit memory", "audit the stores", "prune lessons/facts/observations", "clean up assist stores", or wants a quality sweep of the assist-* data stores.
---

# Audit Memory

Review the assist-* MCP data stores and prune low-quality or redundant entries to maintain a high signal-to-noise ratio.

> **Despite the name, this skill audits all three assist-* stores**, not just lessons: assist-memory (lessons), assist-project (facts), and assist-skill (observations). The audit is registry-driven — a single generic loop runs against whichever stores you select, parameterized by the Store Registry below. Adding a future server is a one-row change to that table.

## Metadata

| Field | Value |
|---|---|
| Version | 2.1 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes. (2.0: generalized from a single-store lesson audit to a multi-store, registry-driven audit.)

---

## Store Registry

Each row describes one auditable store. The audit loop reads this table to know which tools to call, which signals apply, and how to detect duplicates. **To add a future server, add a row.**

| Store | Entity | list / search / update / delete tools | Usage counter | Dedup key | Scope | Store-specific notes |
|---|---|---|---|---|---|---|
| `assist-memory` | lesson | `memory_list_lessons` / `memory_search_lessons` / `memory_update_lesson` / `memory_delete_lesson` | yes (`times_referenced`) | `applies_when` | global | — |
| `assist-project` | fact | `project_list_facts` / `project_search_facts` / `project_update_fact` / `project_delete_fact` | **no** | `scope` + `key` + `context` | project-scoped (repo basename) | Zero-use phase N/A. Extra check: same `scope`+`key` collisions. |
| `assist-skill` | observation | `skill_list_observations` / `skill_search_observations` / `skill_update_observation` / `skill_delete_observation` | yes (`times_referenced`) | `skill_name` + `summary` | global | Has lifecycle `status`. See division of labor with `triage-observations` below. |

**Division of labor with `triage-observations`:** `triage-observations` owns disposition of **open** observations (mark planned / dismiss / update / delete). This skill owns pruning **hygiene** across stores: zero-use, stale, near-duplicate, and cleanup of already-resolved (`done` / `dismissed`) observations. Do not re-triage open observations here — defer those to `triage-observations`.

---

## Step 1 — Choose Stores and Load

Ask which stores to audit:

```
Audit all stores, or specific ones? [all / assist-memory / assist-project / assist-skill]
```

- `all` → audit every store in the registry, in table order (assist-memory, assist-project, assist-skill).
- A name or list of names → restrict the audit to those stores only.

For each selected store, call its **list tool** to load all entries and report the store state:

```
<store>: N <entity>s total
```

If the MCP tools aren't available in this session, route through the fallback (substitute the selected store's server + list tool):

```bash
node scripts/mcp-call.mjs assist-memory  memory_list_lessons       '{}'
node scripts/mcp-call.mjs assist-project project_list_facts        '{}'
node scripts/mcp-call.mjs assist-skill   skill_list_observations   '{}'
```

If a selected store is empty, output "`<store>`: nothing to audit." and move to the next store. If all selected stores are empty, stop.

Then run the four phases below **per store**, in order. Skip any phase the store's registry row marks N/A.

---

## Step 2 — Phase A: Zero-Use Entries

**Applies only to stores with a usage counter** (`assist-memory`, `assist-skill`). Skip entirely for `assist-project` (facts have no counter).

Filter to entries where `times_referenced == 0` — primary pruning candidates; they've never helped anyone. For each, show:

```
[ZERO USE] <title/summary>
  trigger: <applies_when | summary>
  Added: <created_at>
  Preview: <first 100 chars of content/detail>

  Action: [keep] [update] [delete]
```

- **keep** — leave unchanged
- **update** — prompt for the change, then call the store's **update tool**
- **delete** — call the store's **delete tool**

For `assist-skill`, restrict zero-use deletion candidates to observations whose `status` is `done` or `dismissed`. Leave zero-use `open`/`planned` observations to `triage-observations`.

If there are more than 10 zero-use entries, batch-show 5 at a time and ask "Continue reviewing? (y/n)" between batches.

---

## Step 3 — Phase B: Stale Entries

**Applies to all stores.** Filter to entries older than 90 days by `updated_at`. Show a count:

```
<store>: N <entity>s haven't been updated in 90+ days.
Review them for stale content? (y/n)
```

If yes, show each in the `[AGED]` review format from Phase A (keep / update / delete via the store's tools). Focus on time-sensitive content (version numbers, API names, deprecated patterns, renamed files).

If no, report the deferred count:

```
Deferred: N <entity>s haven't been updated in 90+ days. Re-run this skill to review them.
```

Then proceed to Phase C.

---

## Step 4 — Phase C: Near-Duplicates

**Applies to all stores.** For each entry, run the store's **search tool** with the entry's most distinctive text (its dedup key per the registry):

```
memory_search_lessons({ query: "<applies_when>" })
project_search_facts({ query: "<scope> <key>" })
skill_search_observations({ query: "<summary>" })
```

Identify pairs whose dedup-key fields or content are highly similar. For each suspected pair:

```
[POSSIBLE DUPLICATE] (<store>)
A: <label A> (id: <id>)
   Key: <dedup key A>
   Preview: <first 60 chars of content/detail>
B: <label B> (id: <id>)
   Key: <dedup key B>
   Preview: <first 60 chars of content/detail>

Action: [merge into A] [merge into B] [keep both] [delete A] [delete B]
```

- **merge into A/B** — update the kept entry to absorb the other's unique content (update tool), then delete the other (delete tool)
- **keep both** — leave both unchanged
- **delete A/B** — call the store's delete tool

---

## Step 5 — Phase D: Store-Specific Checks

- **`assist-project` (facts) — scope+key collisions.** Group facts by `scope`+`key`. Two facts sharing the same `scope`+`key` are almost always a stale/superseded pair. Present each colliding group and offer to merge into the newer one or delete the older. (This is the facts equivalent of the zero-use phase they can't run.)
- **`assist-skill` (observations) — resolved cleanup.** Surface observations whose `status` is `done` or `dismissed` and that are old or no longer informative. Offer to delete. **Do not** prompt disposition for `open`/`planned` observations — that is `triage-observations`' job.
- **`assist-memory` (lessons)** — no store-specific extras beyond Phases A–C.

---

## Step 6 — Report

```
Audit complete.
Stores audited: <list>

Per store — entries reviewed / deleted / updated / kept:
  assist-memory:   N / N / N / N
  assist-project:  N / N / N / N
  assist-skill:    N / N / N / N

Totals: <before> → <after>
```

---

## Step 7 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Step 8 — Capture Lessons (using-assist-memory)

If the audit surfaced a reusable insight about store health, pruning patterns, or duplication signatures, record it:

1. `memory_search_lessons({ query: "<3-5 words from the insight>" })` — search first to dedup
2. Existing match → `memory_update_lesson` (preferred)
3. Nothing similar → `memory_add_lesson`

Example insights: "lessons older than 90 days rarely referenced", "facts with identical scope+key are stale", "observations with summary <40 chars often lack specificity".

Most audits produce nothing worth saving — restraint is expected.

---

## Guidelines

- Never delete or merge without explicit per-entry user confirmation — these are destructive and permanent.
- Prefer the store's update tool over delete when the entry has the right idea but poor expression.
- The goal is a set of sharp, signal-rich stores, not encyclopaedias; ruthless pruning is healthy. Rough targets: 20–60 lessons, a lean fact set per project, a tight observation backlog.
- `assist-project` is project-scoped — `project_list_facts` returns only the current repo's facts. Audit each repo separately.
- Respect the `triage-observations` boundary: this skill prunes hygiene; `triage-observations` disposes of open observations.
- If a store passes every phase clean, say so — a clean audit is a good outcome. Do not manufacture findings.
- Do not add new entries during an audit; capture any insight afterward using the normal `using-assist-memory` / `using-assist-skill` capture procedures.
