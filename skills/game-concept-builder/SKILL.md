---
name: game-concept-builder
description: Collaboratively turn a rough game idea into a comprehensive, buildable Game Concept Document (docs/GAME_CONCEPT.md) through a guided, exploratory, section-by-section interview, then bridge the locked design into development via the create-plan skill. Use when the user wants to "design a game", "build a game concept document", "write a GDD", "flesh out a game idea", "plan a game", or turn a game concept into a buildable spec. Designed for a split setup where the design and code live in a separate build repo from this toolbelt.
---

# Game Concept Builder

Turn a game idea — however rough — into a single living `docs/GAME_CONCEPT.md` in the build repo that is sharp enough to actually build from. Run a collaborative, exploratory interview that locks the creative core first, expands only where the project earns it, keeps the document internally consistent, recommends an ambition level and tech stack once the mechanics are clear, and finally hands the design to `create-plan` so the game can be built.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-02 |

Versioning: increment the minor version for additive changes (new sections, new question banks); increment the major version for breaking changes (removed steps, changed file layout or handoff contract).

---

## Operating principles

These shape every step. Hold them throughout the interview.

- **One source of truth.** Everything lives in a single `docs/GAME_CONCEPT.md` in the build repo. Edit it in place as answers arrive — never let the design live only in chat.
- **Core before chrome.** Lock concept → pillars → core loop → mechanics before touching narrative, art, or production. A beautiful art section bolted to a vague loop is wasted work.
- **Pillars are the filter.** Once design pillars exist, every later proposal must earn its place by serving a pillar. If a mechanic, feature, or system serves no pillar, flag it and ask whether to cut it or add a pillar.
- **Collaborative and exploratory, not extractive.** Don't just transcribe answers. Propose options, name trade-offs, surface 1–2 concrete reference titles ("this is the *Hades* model vs. the *Dead Cells* model"), and push back when something fights the core fantasy. The user came to design *with* Claude, not to fill out a form.
- **Always show, then ask.** When a section is fuzzy, draft a concrete strawman and ask the user to react to it. Reacting to a proposal is far easier than answering an open prompt.
- **Recommend, don't stall, on scope and stack.** Ambition level and tech stack are often undecided at the start. Don't block on them — proceed, and once the mechanics are clear make a reasoned recommendation for each (with trade-offs) and confirm it.
- **Specific beats exhaustive.** A sharp, decisive 3-page concept doc beats a vague 30-page one. Capture decisions and the *reasoning* behind them; defer open questions to a tracked `## Open Questions` list rather than padding.

---

## Step 1 — Gather Context

If the assist-memory MCP tools are available, query for relevant lessons first:

```
memory_relevant_lessons({
  task_description: "building a game concept document for <one-line game concept>"
})
```

Apply returned lessons to how you run the interview. Call `memory_record_used({ id })` for each lesson that shapes a decision. If the tools aren't present, fall back to the `assist-mcp-fallback` skill; if that's unavailable too, skip silently and continue.

Then establish the seed before writing anything:

- **The seed idea:** What is the game, in the user's own words? (one or two sentences — capture verbatim)
- **Build repo:** Which repository will hold the design doc and the eventual code? Confirm the target repo and branch — this skill assumes the design lives separately from this toolbelt.
- **Existing material:** Is there a prior concept doc, notes, a prototype, or a reference doc to read first? If so, read it and resume rather than restart.
- **Maturity:** Is the concept fuzzy (just a vibe) or concrete (mechanics already in mind)? This sets how hard Step 3 leans on proposing vs. eliciting.
- **Ambition & constraints:** Solo hobby, game jam, or commercial? Target platform(s)? Any hard constraints (engine, no-budget art, must ship in N weeks)? If undecided, note it and plan to recommend later (Step 3, after Mechanics).

Ask only what's missing — don't re-ask anything the user already volunteered. One tight round of clarification beats a misaimed interview.

If the assist-project MCP tools are available, record durable constraints as facts (target platform, engine choice, hard deadlines, scope ceiling) so later sessions inherit them:

```
project_set_fact({ scope: "game", key: "<e.g. target-platform>", value: "<decision>" })
```

---

## Step 2 — Create the Living Document

1. Location: default to `docs/GAME_CONCEPT.md` in the build repo. Create the `docs/` folder if absent.
2. If a concept doc already exists, **stop and offer to resume/extend it** rather than overwrite.
3. Write the initial scaffold using the **Game Concept Document template** below. Fill in the title and the captured seed idea immediately; leave the rest as section headers with `> _Not yet designed._` placeholders so the structure is visible from the start.
4. Commit the scaffold to the build repo's working branch, then tell the user the file exists and will grow section by section as you go.

The document is the artifact. From here on, every answer updates `docs/GAME_CONCEPT.md` in place.

---

## Step 3 — Run the Guided Interview

Walk the sections **in order, deepest-core first**. For each section: explain its purpose in one line, work the **question bank**, propose concrete options with trade-offs and 1–2 reference titles, then **write the section into the doc** before moving on. Confirm each section with the user ("does this capture it? anything to change before we move on?") so the doc stays a true record.

After the **Core** block (sections 1–4) is locked, **offer the expansion sections as a menu** rather than marching through them — let the user pick what matters for their game and stage. A jam prototype may stop after Core; a commercial RPG may want all of them.

### Core sections (do these in order, always)

**1. High Concept & Vision**
- One-sentence pitch (the "elevator pitch"). What *fantasy* does the player get to live?
- Genre + sub-genre, and the closest 2–3 comparison titles ("X meets Y").
- Why play this over those comparisons? The hook / unique twist.
- Target player & platform. Session length (5-min bursts vs. 100-hour epic).
- Tone in three adjectives.

**2. Design Pillars**
- Distill 3–5 pillars: the load-bearing values every decision serves (e.g. "Tense, deliberate combat"; "Discovery over direction"; "Every run feels different").
- Each pillar gets a name + one sentence on what it means in practice and what it rules *out*.
- State explicitly to the user that these become the filter for the rest of the document.

**3. Core Gameplay Loop**
- The moment-to-moment loop: what does the player *do* over and over? (e.g. explore → fight → loot → upgrade → repeat).
- Map the nested loops: second-to-second (controls/feel), minute-to-minute (encounters), session-to-session (meta progression).
- The reward at each loop tier, and what creates tension/risk.
- Why is this loop *fun on its own* before any content is added?

**4. Mechanics & Systems**
- Enumerate the systems that power the loop: combat, movement, resources, crafting, economy, progression, etc.
- For each: what it does, how it interacts with other systems, and **which pillar it serves**. Flag any system that serves no pillar.
- Player progression: how does the player grow (skill, gear, narrative, mastery)? Power-curve shape?
- Controls / input scheme at a high level.
- Failure & difficulty: what does losing mean? How is challenge tuned?

> **Scope & stack recommendation (do this once Mechanics is locked).** If ambition or tech stack were left undecided in Step 1, now make a reasoned recommendation for each: an ambition tier (jam / hobby / commercial) that the mechanics justify, and a tech stack that fits the platform, the team, and the loop (name 2–3 candidates with trade-offs). Confirm both with the user and record them as `assist-project` facts and in the doc's Production section.

### Expansion sections (offer as a menu after Core)

**5. Narrative & World** — premise, setting, lore, characters, factions, how story is delivered (cutscene / environmental / emergent), writing tone, and how narrative reinforces the pillars.

**6. Art, Audio & UX** — visual direction & references/mood, character & environment style, UI/UX principles and key screens, audio & music direction, and accessibility (remappable controls, colorblind support, difficulty options).

**7. Content & Level Design** — content types and volume (levels, enemies, items, quests), level/encounter design principles, pacing & difficulty curve, and replayability / endgame.

**8. Production & Tech** — scope & milestones, **MVP / vertical-slice definition**, tech stack & engine, team & roles, timeline, risks & mitigations, and (if commercial) monetization model, pricing, and success metrics.

> Keep a running `## Open Questions` section. Whenever a decision is deferred or contested, log it there instead of stalling the interview.

---

## Step 4 — Consistency & Vision Pass

Once the chosen sections are drafted, do a coherence sweep of the whole document and fix or flag:

- **Pillar alignment:** Does every major mechanic/system/feature trace to a pillar? List orphans.
- **Loop integrity:** Do the mechanics actually produce the stated core loop? Any system with no place in the loop?
- **Scope reality check:** Does the feature set fit the stated ambition/constraints? Call out scope risk plainly.
- **Contradictions:** Tone, audience, session length, and platform should agree across sections (e.g. "5-minute mobile sessions" vs. "deep 80-hour narrative").
- **Gaps:** Anything a developer would immediately need that's missing.

Present findings as a short list and resolve them with the user. Update the doc. Bump its version/changelog line.

---

## Step 5 — Bridge to Development

When the user is ready to build, hand the design off to implementation:

1. Confirm the **MVP / vertical slice** is defined (Step 3 section 8). If not, define it now — the smallest playable build that proves the core loop is fun.
2. Identify the first 1–3 buildable chunks (typically: project skeleton → core-loop prototype → one complete vertical slice).
3. For each chunk, invoke the repo's **`create-plan`** skill, passing the relevant concept-doc sections as context so each plan is grounded in the design. Produce a short, ordered **Build Roadmap** in the doc that lists these plans in priority order. Plans and code land in the **build repo**.
4. Hand off. From here `create-plan` / `implement-plan` own execution; `docs/GAME_CONCEPT.md` remains the source of truth that those plans reference.

Don't generate code here — this skill produces the design and the roadmap, then delegates the build.

---

## Step 6 — Capture Lessons (using-assist-memory)

If assist-memory is available and building this concept doc surfaced a **reusable, non-obvious, durable** insight about *the design or documentation process itself* (not a fact about this one game), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`. Most sessions produce nothing worth saving; silent restraint is correct.

---

## Step 7 — Capture Skill Observations (using-assist-skill)

Separately, ask whether **the game-concept-builder skill itself** surfaced something worth improving — a missing question-bank entry, friction in the interview order, an optimization. If it clears the `using-assist-skill` bar (about the skill not the game, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Game Concept Document template

```markdown
# <Game Title> — Game Concept Document

> **Status:** Draft · **Doc version:** 0.1 · **Last updated:** <date>
> **Logline:** <one-sentence pitch>

## 1. High Concept & Vision
> _Not yet designed._

## 2. Design Pillars
> _Not yet designed._

## 3. Core Gameplay Loop
> _Not yet designed._

## 4. Mechanics & Systems
> _Not yet designed._

## 5. Narrative & World
> _Optional — not yet designed._

## 6. Art, Audio & UX
> _Optional — not yet designed._

## 7. Content & Level Design
> _Optional — not yet designed._

## 8. Production & Tech
> _Optional — not yet designed._

## Build Roadmap
> _Populated by Step 5 (vertical slice → create-plan)._

## Open Questions
- <tracked deferred decisions>

## Changelog
- <date> — v0.1 — Initial scaffold.
```

---

## Guidelines

- `docs/GAME_CONCEPT.md` is the **source of truth**, and it lives in the **build repo**, not this toolbelt. Update it in place every step; never let the design exist only in chat.
- Lock the Core block (concept → pillars → loop → mechanics) before any expansion section. Refuse to deep-dive art or lore over a still-fuzzy loop — say why.
- Every mechanic, feature, and system must serve a stated pillar. Surface orphans rather than quietly keeping them.
- Propose, don't just transcribe. Offer concrete options, name trade-offs, cite 1–2 reference games, and push back when something fights the core fantasy.
- Don't stall on undecided ambition or stack — proceed and recommend both once mechanics are clear, then record them as `assist-project` facts.
- Prefer a sharp, decisive document over an exhaustive vague one. Park undecided items in `## Open Questions`, not in padded prose.
- Match the user's ambition: a game jam needs Core + a thin slice; a commercial title earns the full expansion set. Don't over-engineer a hobby project's concept doc.
- This skill designs and roadmaps; it delegates the actual build to `create-plan` / `implement-plan`.
