---
title: "Generalize audit-memory to audit any/all assist-* MCP data stores (keep the name)"
type: refactor
created: "2026-06-03"
status: not-started
related: ["improve-skill-audit-memory_454fbb70.plan.md"]
---

# Generalize audit-memory to audit all assist-* stores

## Context

Generalize the single-store `audit-memory` skill (keeping its name and folder) into a registry-driven skill that prunes low-quality/redundant entries across all three assist-* data stores: assist-memory (lessons), assist-project (facts), assist-skill (observations). A store-descriptor registry table parameterizes a generic audit loop with a store-selection prompt (all/specific). assist-project facts have **no usage counter** so the zero-use phase is skipped for them; assist-skill is included but divides labor with `triage-observations` (which owns open-item disposition). No rename, no re-symlink, no MCP server code changes.

## Todos

- [ ] Update `audit-memory/SKILL.md` frontmatter description — broaden to all 3 stores (keep name)
- [ ] Bump `audit-memory/SKILL.md` Metadata version to 2.0, Updated 2026-06-03
- [ ] Add Store-Descriptor Registry table to `audit-memory/SKILL.md`
- [ ] Rewrite Step 1 (Load) — store-selection prompt + per-store list + 3-server fallback
- [ ] Generalize zero-use phase — gate on `has_usage_counter`, skip facts
- [ ] Generalize stale phase — >90d `updated_at` across selected stores
- [ ] Generalize near-duplicate phase — per-store search tool + dedup key
- [ ] Add store-specific phase — facts scope+key collisions; observations done/dismissed
- [ ] Update Report/Guidelines; reference `using-assist-skill` capture (no copy-paste)
- [ ] Update `audit-memory/SETUP.md` — all-3-server prerequisites + when-to-run
- [ ] Add reciprocal cross-link in `skills/triage-observations/SKILL.md`
- [ ] Verify — `/skills` shows broadened description, skill loads

## Notes

**Name decision:** keep the skill named `audit-memory` (folder, frontmatter `name`, and existing `~/.claude/skills/audit-memory` symlink all unchanged). Only behavior + description broaden. The name stays memory-centric but trigger muscle-memory is preserved.

**Store-descriptor registry (the core abstraction).** One row per store; adding a future server is a one-row change. Columns:

| Store | Entity | list / search / update / delete tools | Usage counter | Dedup key | Scope | Notes |
|---|---|---|---|---|---|---|
| assist-memory | lesson | memory_list_lessons / memory_search_lessons / memory_update_lesson / memory_delete_lesson | yes (`times_referenced`) | applies_when | global | — |
| assist-project | fact | project_list_facts / project_search_facts / project_update_fact / project_delete_fact | **no** | scope+key+context | project-scoped (repo basename) | zero-use phase N/A; extra: scope+key collisions |
| assist-skill | observation | skill_list_observations / skill_search_observations / skill_update_observation / skill_delete_observation | yes (`times_referenced`) | skill_name+summary | global | lifecycle `status`; triage-observations owns OPEN disposition |

**Generic audit loop (per selected store):** Phase A zero-use (only if `has_usage_counter`) → Phase B stale (>90d updated_at) → Phase C near-duplicate (store's search tool + dedup key) → Phase D store-specific. Every destructive action keeps per-entry confirmation (preserve audit-memory's safety guideline). Iterate selected stores in a stable order so an interrupted run is resumable.

**Division of labor with triage-observations (decision made with user):** triage-observations owns disposition of OPEN observations (planned/dismiss/update/delete). audit-memory owns pruning hygiene: stale, near-duplicate, zero-use, and cleanup of `done`/`dismissed` observations. SKILL.md Phase D must state this boundary and cross-link triage-observations; add a reciprocal note in triage-observations/SKILL.md Guidelines.

**Shared-procedure reference (lesson lsn_331eee8405d3):** do NOT copy-paste the skill-observation capture procedure — keep the 2-line reference to `using-assist-skill`. Same for the MCP fallback: generalize the existing `scripts/mcp-call.mjs` block to all three servers (e.g. `node scripts/mcp-call.mjs assist-project project_list_facts '{}'`), don't invent new wrapper behavior.

**Selection-prompt pattern:** mirror mcp-server-auditor Step 2 — "Audit all stores, or specific ones? [all / list names]"; restrict the loop to named stores if specified. Default to assist-memory's existing behavior when run with no preference is NOT required — prompt every time.

**Out of scope:** no rename, no re-symlink; no MCP server code changes; no new MCP tools; assist-project does NOT gain a usage counter (handle its absence gracefully).

**Verify step:** run `/skills` (audit-memory present with the broadened description), confirm SKILL.md frontmatter is valid YAML and the skill still loads.
