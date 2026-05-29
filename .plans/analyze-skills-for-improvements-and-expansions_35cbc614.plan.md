---
title: "Analyze skills/ folder and produce an implementation plan for improvements"
type: "feature"
created: "2026-05-29"
status: in-progress
related: []
---

# Analyze Skills for Improvements and Expansions

## Context

Four skills exist in `skills/` (create-plan, continue-plan, implement-plan, using-assist-memory). The goal is to systematically audit each skill for gaps, edge cases, and enhancement opportunities, identify missing skills, synthesize the findings, and use `create-plan` to generate a prioritized implementation plan for acting on those findings. All four `SKILL.md` files and the `.plans/` directory are in scope.

## Todos

- [x] Analyze `skills/create-plan/SKILL.md` — document gaps, edge cases, missing features
- [x] Analyze `skills/continue-plan/SKILL.md` — document gaps, edge cases, missing features
- [x] Analyze `skills/implement-plan/SKILL.md` — document gaps, edge cases, missing features
- [x] Analyze `skills/using-assist-memory/SKILL.md` — document gaps, edge cases, missing features
- [x] Identify cross-skill inconsistencies — compare all four skills for redundancies and gaps
- [x] Research new skills — determine what additional skills would complete the suite
- [x] Synthesize findings into `.plans/skill-improvements-findings.md`
- [ ] Invoke `create-plan` to generate implementation plan from synthesized findings
- [ ] Review implementation plan — verify todos are actionable, ordered, and complete

## Notes

All four skill files were read upfront in one batch before plan creation (per "Batch related file reads" lesson `lsn_49cf78afc1ee`).

**Known analysis targets surfaced during planning:**

`create-plan`:
- No dependency notation between todos (e.g. "step B requires step A complete")
- No optional vs. required todo distinction
- No guidance on handling stale or abandoned plans; no `abandoned`/`on-hold` status in lifecycle
- Hash generation uses `sha256sum` which is unavailable on macOS; should use `shasum -a 256`
- No guidance on committing the plan file itself to git after creation
- No guidance on whether `.plans/` should be git-tracked or gitignored
- `related:` field never shown non-empty — format is unclear (filename? full path? title?)
- Slug algorithm underspecified for consecutive punctuation, leading/trailing dashes, apostrophes, non-ASCII
- Split guidance (>15 steps) says stop and ask but doesn't say where to persist already-gathered context
- Step 4 confirm options are `[start]`/`[adjust]` — implicit "proceed"/"yes" responses not handled
- No deadline/target-date field in plan frontmatter
- No per-todo effort estimate (S/M/L) to flag oversized steps or aid prioritization
- No concrete filled example; template uses only placeholders
- Hash collision risk: `date +%s` is second-precision; two plans created same second collide after creation

`continue-plan`:
- No explicit escalation path when a `[!]` blocked todo cannot be resolved; "report it and stop" is undefined
- No guidance for plan files modified externally (outside the skill's own edits)
- Missing branch-suggestion step that `implement-plan` includes in its pre-flight
- No structural validation on resume (implement-plan checks for required Test/Reproduce/Rollback todos; continue-plan skips this)
- No commit message format specified (implement-plan says use todo text as subject; continue-plan is silent)
- "All plans complete" case unhandled in Step 1
- Multi-in-progress list format unspecified — "list them and ask" doesn't say what info to show
- No validation of inconsistent plan state (status: not-started with some [x] todos)
- No "what changed since last session" guidance — no prompt to check git log/diff before resuming
- Lesson capture step is copy-paste of implement-plan — dual maintenance burden
- No stale-plan handling for plans in-progress for weeks with no re-validation of assumptions

`implement-plan`:
- Branch creation is "suggested" in pre-flight but not enforced — ambiguous whether to create automatically, ask, or just display
- No rollback guidance if a committed todo later causes test regressions
- No explicit handling for running multiple plans in sequence
- Post-"no" behavior in pre-flight confirmation is undefined
- Mid-todo scope discovery (realizing a step needs splitting) has no defined procedure
- Commit subject truncation unaddressed for todos exceeding 72 chars
- Pre-flight todo matching is keyword-based and fragile ("Reproduce" but not "Add failing test")
- No environment pre-check (deps installed, project builds) before execution begins
- No guidance for dirty working tree (uncommitted WIP) at skill start
- No clear error message when accidentally run on an in-progress plan
- Report completion includes "Commits: N" which continue-plan's completion step omits

`using-assist-memory`:
- No guidance for when `memory_relevant_lessons` returns zero results (common on new/empty store)
- Does not mention `memory_list_lessons` or `memory_get_lesson` tools; users can't discover browse/fetch-by-id capability
- No guidance on resolving a conflict between a stored lesson and current code state (not clearly wrong, just out of sync)
- `memory_record_used` bar ("when it changes what you do") is hard to evaluate in practice; needs concrete examples
- Dedup search query craft unaddressed — poor queries cause silent duplicates
- No lesson aging/pruning guidance; no `created_at` visibility in skill
- Lesson granularity unspecified — no guidance on how broad vs. narrow a lesson should be
- No "too narrow" bad-lesson example to show the other failure mode
- No bootstrapping guidance for seeding an empty store with useful starter lessons
- "Trivial vs. non-trivial" distinction for when to query is subjective with large grey zone
- "Durable = still true next month" threshold is arbitrary and unexplained
- "Never store codebase-specific facts" assumes multi-project use; single-project personal tools benefit from local-specific lessons

**Potential new skills — evaluated and prioritized:**

High value:
- `list-plans` — formatted dashboard table: title, type, status, progress (X/N done), created date
- `archive-plan` — completes lifecycle: prompt for reason, set status to `abandoned`, capture partial insights to memory, link reason in Notes
- `seed-memory` — bootstrap empty store: detect empty, walk starter lesson categories, help write 3–5 quality initial lessons
- `audit-memory` — review store for zero-use/stale/duplicate lessons: sort by times_referenced, flag old lessons, identify near-duplicates

Medium value:
- `split-plan` — executable split procedure: accept plan + split-point, produce two linked plan files, mark original abandoned, wire `related:` links
- `review-plan` — deep pre-execution audit beyond pre-flight: context accuracy, todo order rationale, conflicts with active plans

**Cross-skill inconsistencies identified:**
- Commit message format: `implement-plan` specifies todo text as subject; `continue-plan` just says "commit" with no format guidance
- Lesson capture Step 5 is copy-paste identical in `implement-plan` and `continue-plan` — dual maintenance burden
- Completion report diverges: `implement-plan` includes "Commits: N"; `continue-plan` does not
- Structural pre-flight (required todos by type) runs only in `implement-plan`; `continue-plan` has no equivalent — invalid plans bypass all guards if resumed
- Redundant status update: `continue-plan` selects in-progress plans in Step 1, then Step 4 sets status to in-progress again
- Memory query step number differs: `create-plan` Step 1, `implement-plan`/`continue-plan` Step 2 — shared pattern hard to internalize
- Memory consult/capture behavior re-documented in every execution skill instead of delegating to `using-assist-memory` as canonical reference
- `implement-plan` includes a branch-suggestion pre-flight check; `continue-plan` does not, creating an inconsistency when resuming on a new machine or branch
- All four skills carry a `Version: 1.0` metadata field with no upgrade path, no Last-Updated, no changelog
- `create-plan` is silent on committing the plan file itself to git
- Terminology inconsistency: `implement-plan` calls validation "Pre-flight Check"; `continue-plan` calls its equivalent "Display Status"
