---
name: using-assist-skill
description: Consults the assist-skill MCP server for the backlog of observations about a skill before using or improving it, and captures new observations afterward when a skill could be optimized, expanded, replaced, or showed friction. Use whenever you invoke one of this repo's skills, or are about to edit a skill, so prior ideas inform the work and fresh insights are recorded. Applies whenever skill usage could benefit from or contribute to the skill-improvement backlog.
---

# Using Assist Skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

> **If the `skill_*` tools aren't callable in this session** (e.g. a web/remote session that didn't connect the project MCP servers), don't skip the loop — route the same calls through the `assist-mcp-fallback` skill's wrapper: `node scripts/mcp-call.mjs assist-skill <tool> '<jsonArgs>'`. Same tool names, same arguments, same store.

---

You have an `assist-skill` MCP server: a curated, actionable backlog of ideas for making this repo's skills better. Where `assist-memory` remembers *how to do the work*, `assist-skill` remembers *how to improve the tools that do the work*.

This skill encodes two habits that work as a loop around **every time you use a skill**:

1. **Consult before you use or improve a skill** — pull up its open backlog first.
2. **Capture after you use a skill** — record durable improvement ideas, but only when they clear the bar.

The value comes from **curation, not volume**. A backlog of 30 sharp, deduplicated, *actionable* observations is worth more than 300 vague gripes. Treat every capture as a backlog item a future you will have to triage and act on.

---

## Part 1 — Consult (before using or improving a skill)

When you're about to invoke one of this repo's skills on a non-trivial task — or about to *edit* a skill — first call:

```
skill_relevant_observations({
  skill_name: "<the skill, e.g. 'create-plan'>"
})
```

This returns the live backlog (open + planned observations) for that skill, freshest and highest-priority first.

Do this when you:
- Invoke a skill on a real, multi-step task (not a trivial dry run)
- Are about to modify a skill's `SKILL.md` or behaviour
- Notice the same skill keeps coming up and want to see what's already been flagged

**Then:**
- Let known friction and ideas shape how you use the skill. Don't recite the backlog at the user unless asked — just let it inform you.
- When an observation actually informs a change you make, call `skill_record_used({ id })`, and once the change ships, move it with `skill_set_status({ id, status: "done", note })`.
- If `skill_relevant_observations` returns nothing: proceed as normal. An empty backlog is expected for a skill nobody has flagged yet.
- For a topic that spans skills (e.g. "all token-cost ideas"), use `skill_search_observations` instead.

---

## Part 2 — Capture (after using a skill)

After you finish using a skill, briefly ask: *did anything about the skill itself stand out?* If yes and it clears the bar, capture it. **Capture is gated by a bar, not automatic.**

### The capture bar

Only record an observation if you can answer **yes** to all three:

1. **About the skill, not the task** — is this about how the *skill* behaves (slow, missing a case, clunky), rather than the substance of the work you were doing? Insights about the *work* belong in assist-memory; insights about the *skill* belong here.
2. **Actionable** — could someone act on this — change a step, broaden a trigger, write a new skill? If you can't imagine the change, it's a gripe, not an observation.
3. **Durable** — will it still be a good idea next month, independent of this one task's specifics?

If any answer is no, **don't capture.** Silent restraint is correct and expected. Most skill invocations go perfectly well and produce nothing worth recording. That is normal.

> Explicitly: do NOT capture an observation every time you use a skill. Doing so floods the backlog with noise and makes triage useless. A high bar is what keeps the backlog worth reading.

### Pick the right `kind`

| kind | Use when… |
|------|-----------|
| `optimization` | An existing skill could be faster, leaner, or cheaper (fewer steps/tokens). The skill works as designed but could be more efficient. |
| `expansion` | An existing skill should broaden its scope to cover a case it currently misses. |
| `new_skill` | Current usage sparked an idea for a brand-new skill. Put the proposed name in `skill_name`. |
| `friction_bug` | Something went wrong, was confusing, or felt clunky while using a skill — the skill's behavior caused friction or a mistake. |
| `other` | Genuinely doesn't fit above — use sparingly. |

### Dedup discipline (this is what keeps the backlog robust)

**Before capturing, always search first.** A new observation that overlaps an existing one should *sharpen the existing one*, not duplicate it.

1. `skill_search_observations({ query: "<3–5 content words from the idea>" })`
   - Prefer specific nouns (`re-reads files`, `oversized plan`, `pr template`) over generic verbs (`fix`, `improve`).
2. If a closely related observation exists → `skill_update_observation` to refine, extend, or correct it. Prefer this.
3. Only if nothing relevant exists → `skill_capture_observation`.

### What a good observation looks like

- **skill_name** — the exact skill, e.g. `create-plan` (or the proposed name for a `new_skill`)
- **kind** — from the table above
- **summary** — short, scannable, specific
- **detail** — *what could be better and why*, in markdown
- **trigger** — what you were doing when it surfaced (drives later context)
- **tags** — 1–3, free-form

**Good observation:**
> skill_name: "create-plan", kind: "optimization"
> summary: "create-plan re-reads files already in context"
> trigger: "used create-plan on a 12-file refactor"
> detail: "It re-read three files already loaded earlier in the session. Skipping reads for files already in context would cut tokens with no loss of fidelity."
> tags: ["planning", "token-cost"]

**Bad observation:** *"create-plan could be better."* — not actionable, can't be triaged.

### What never belongs here

- Insights about the *work itself* (how to debug X, how to refactor Y) → that's `assist-memory`.
- One-off task facts or codebase trivia → project conventions, not the skill backlog.
- Vague dissatisfaction with no imaginable change.

Observations are for **concrete, actionable improvements to skills**, not reference material or venting.

---

## Part 3 — Keep the backlog uncluttered

The backlog only stays useful if resolved items leave the `open` view:

- When an idea is accepted and you intend to do it → `skill_set_status({ id, status: "planned" })`.
- When the change ships → `skill_set_status({ id, status: "done", note: "shipped in <ref>" })`.
- When you consciously decide *not* to do it → `skill_set_status({ id, status: "dismissed", note: "<why>" })`. Prefer this over deleting; the record explains why an idea was set aside.
- Reserve `skill_delete_observation` for true junk (test entries, accidental captures).

Periodically, list the open backlog for a skill you're working on and triage stale items.

---

## The loop, in one picture

```
about to use / edit a skill
   └─ skill_relevant_observations ──► let it inform you ──► skill_record_used (if it shaped a change)
                                                              │
skill gets used                                               │
   └─ did the SKILL itself show something actionable & durable?
        ├─ no  ──► capture nothing (the common case)
        └─ yes ──► skill_search_observations
                     ├─ similar exists ──► skill_update_observation  (preferred)
                     └─ nothing similar ─► skill_capture_observation

change shipped? ──► skill_set_status(done) ── keeps the open backlog sharp
```

---

## Tool Reference

All available assist-skill MCP tools:

| Tool | Purpose |
|------|---------|
| `skill_relevant_observations` | Pull the live backlog for a skill (use before using/editing it) |
| `skill_record_used` | Increment use counter on an observation that informed a change |
| `skill_search_observations` | Full-text search across all observations (use before capturing, to dedup) |
| `skill_capture_observation` | Capture a new observation (only after searching for duplicates) |
| `skill_update_observation` | Update an observation's content (preferred over a duplicate) |
| `skill_set_status` | Move an observation through open → planned → done/dismissed |
| `skill_get_observation` | Fetch a single observation by ID |
| `skill_list_observations` | List/filter observations (useful for triaging the backlog) |
| `skill_delete_observation` | Delete an observation by ID (for junk only) |

---

## Guidelines

- Always search before capturing — `skill_search_observations` first, then prefer `skill_update_observation` over `skill_capture_observation`
- The bar for capture is high: actionable, durable observations about the skill itself — not about the work done during the run
- Silent restraint is correct. Most skill runs produce nothing worth capturing.
- Record usage with `skill_record_used` for every observation that shapes a decision, not just ones you quote directly
