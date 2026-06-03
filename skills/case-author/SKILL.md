---
name: case-author
description: Conduct a guided, structured-choice interview that walks the user through hand-authoring the base layer of a Mound City world — a case's Core 5W+H hard truths (what/who/where/when/how) plus a keyFact crux, the key people, places, and factions (interests/temperament/members/ally-rival ties) — then emit it as typed builder-API calls into src/engine/world/<slug>.ts that export an AuthoredWorld. Procgen later fills in the lie, the rest of the cast, and all records — the user never authors those. Use when the user wants to "author a case", "write the hard truths", "add a case", "create a faction", "build/author a Mound City world", "design a cold case", or feed the case generator authored ground truth. Runs in the build repo against docs/authoring-interview.md (the canonical interview spec) and src/engine/authoring.ts (the builders); mirrors authored cases/factions to assist-project and consults/captures assist-memory lessons.
---

# Case Author

Turn the user's authored "hard truths" into a validated `AuthoredWorld` the generator builds on top of — through a structured, one-question-at-a-time interview that emits builder-API calls.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-03 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Gather context

1. Consult assist-memory: `memory_relevant_lessons({ task_description: "authoring a Mound City case core, factions, and key people" })`. Apply what's relevant; `memory_record_used({ id })` for each lesson that shapes a decision.
2. From the **build-repo root**, consult assist-project for what already exists so you extend rather than duplicate: `project_relevant_facts({ context: "authored Mound City cases, factions, and the faction design" })`.
3. Read **`docs/authoring-interview.md`** — the canonical interview spec and the source of truth for every prompt — and skim `src/engine/authoring.ts` for the exact builder methods and `AuthoringError` messages.

---

## Step 2 — Frame the world

Establish the **world slug** (the `src/engine/world/<slug>.ts` file) and a one-line premise. Recap what the user authors vs. what procgen adds (the table in the spec) so expectations are set up front. If extending an existing world file, **open and extend it — never overwrite**.

---

## Step 3 — Run the interview (per `docs/authoring-interview.md`)

Conduct the interview **bottom-up so every reference resolves: places → people → factions → case core.** For each field, ask a **structured multiple-choice question** — 2–4 options, each with a one-line preview and a **recommended default with reasoning** — never a bare "type it in" box, except for inherently free-text values (a name, the one-line "what happened"), and even then offer 2–3 example options to anchor tone. Confirm each piece, then translate it into the builder call (`definePlace` / `definePerson` / `defineFaction` / `defineCase`).

**Do not author what procgen owns:** the lie/cover-up, the rest of the cast, records, motive/"why", or per-case faction stakes. The per-field prompt details live in `docs/authoring-interview.md` — follow it rather than improvising the field set.

---

## Step 4 — Emit and validate

Assemble the calls into `defineWorld({ places, people, factions, cases })` and write the module to `src/engine/world/<slug>.ts` (export the `AuthoredWorld`; update `src/engine/world/index.ts` if it should be the default). `defineWorld` validates every cross-reference and throws `AuthoringError` on a gap — surface the message verbatim, walk the user back to the offending field, and re-emit. **Do the work behind a single confirmation; don't hand half-finished steps back to the user.**

---

## Step 5 — Verify

Run `npm run typecheck` and `npm test` from the build-repo root. If the generator already consumes the world, offer to generate a case (`new CaseSession(seed)`) and show it. Report typecheck/test results plainly — including failures.

---

## Step 6 — Mirror to assist-project

From the **build-repo root** (so facts partition to this project by `basename(cwd)`), mirror each authored piece so future sessions can read it:
- each authored **case core** → `project_add_fact` (`scope: "case"`, value = the 5W+H + keyFact);
- each authored **faction** → `project_add_fact` (`scope: "faction"`, value = interests/temperament/members/ties).

Search first (`project_search_facts`) and prefer `project_update_fact` over creating duplicates.

---

## Step 7 — Capture authoring lessons (using-assist-memory)

If a durable, reusable insight about the authoring *process* surfaced (not a fact about this one world), capture it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`. Most runs surface nothing; restraint is correct.

---

## Step 8 — Capture skill observations (using-assist-skill)

Separately, ask whether **case-author itself** surfaced something worth improving — a missing prompt, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill, actionable, durable), record it via that skill: search the backlog first (`skill_search_observations`), prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- The canonical interview spec is **`docs/authoring-interview.md`** — reference and follow it; do not duplicate its per-field detail here, or the two will drift.
- Author **bottom-up**; `defineWorld` validation is the safety net — never leave a world that fails it.
- The user authors the **hard truths only**; procgen owns the lie, the cast, and the records. Never author those for them.
- **Structured-choice prompts with a recommended default, every time** — this skill exists to make authoring feel guided, not like filling out a form.
- Split-repo setup: this skill lives in the toolbelt; the authored data, builders, and interview spec live in the **build repo**. Run assist-project calls from the build-repo root.
