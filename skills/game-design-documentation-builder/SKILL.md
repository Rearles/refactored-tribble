---
name: game-design-documentation-builder
description: Collaboratively build a comprehensive Game Design Document (GDD) with the user through a guided, section-by-section interview, then bridge the finished design into development via the create-plan skill. Use when the user wants to "design a game", "write a GDD", "build a game design doc", "flesh out a game idea", "plan a game", or turn a game concept into a buildable spec.
---

# Game Design Documentation Builder

Turn a game idea — however rough — into a single, living `GDD.md` that is comprehensive enough to actually build from. The skill runs a guided interview that locks the creative core first, expands outward into optional depth, keeps the whole document internally consistent, and finally hands the design off to `create-plan` so the game can be built.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-05-29 |

Versioning: increment the minor version for additive changes (new sections, new question banks); increment the major version for breaking changes (removed steps, changed file layout or handoff contract).

---

## Operating principles

These shape every step. Hold them throughout the interview.

- **One source of truth.** Everything lives in a single `GDD.md`. Edit it in place as answers arrive — never let the design live only in chat.
- **Core before chrome.** Lock concept → pillars → core loop → mechanics before touching narrative, art, or production. A beautiful art section bolted to a vague loop is wasted work.
- **Pillars are the filter.** Once design pillars exist, every later proposal must earn its place by serving a pillar. If a mechanic, feature, or system serves no pillar, flag it and ask whether to cut it or add a pillar.
- **Collaborative, not extractive.** Don't just transcribe answers. Propose options, name trade-offs, surface 1–2 concrete references ("this is the *Hades* model vs. the *Dead Cells* model"), and push back when something fights the core fantasy. The user came to design *with* Claude, not to fill out a form.
- **Always show, then ask.** When a section is fuzzy, draft a concrete proposal and ask the user to react to it. Reacting to a strawman is far easier than answering an open prompt.
- **Specific beats exhaustive.** A sharp, decisive 3-page GDD beats a vague 30-page one. Capture decisions and the *reasoning* behind them; defer open questions to a tracked `## Open Questions` list rather than padding.

---

## Step 1 — Gather Context

If the assist-memory MCP tools are available, query for relevant lessons first:

```
memory_relevant_lessons({
  task_description: "building a game design document for <one-line game concept>"
})
```

Apply returned lessons to how you run the interview. Call `memory_record_used({ id })` for each lesson that shapes a decision. If the tools aren't present, skip this silently and continue.

Then establish the seed before writing anything:

- **The seed idea:** What is the game, in the user's own words? (one or two sentences — capture verbatim)
- **Existing material:** Is there a prior `GDD.md`, notes, a prototype, or a reference doc to read first? If so, read it and resume rather than restart.
- **Maturity:** Is the concept fuzzy (just a vibe) or concrete (mechanics already in mind)? This sets how hard Step 3 leans on proposing vs. eliciting.
- **Ambition & constraints:** Solo hobby project, game jam, or commercial? Target platform(s)? Any hard constraints (engine, no-budget art, must ship in N weeks)?

Ask only what's missing — don't re-ask anything the user already volunteered. One tight round of clarification beats a misaimed interview.

---

## Step 2 — Create the Living Document

1. Choose a location: default to `GDD.md` in the repo root unless the user has a games/ or design/ folder, in which case ask.
2. If a `GDD.md` already exists, **stop and offer to resume/extend it** rather than overwrite.
3. Write the initial scaffold using the **GDD template** below. Fill in the title and the captured seed idea immediately; leave the rest as section headers with `> _Not yet designed._` placeholders so the structure is visible from the start.
4. Tell the user the file exists and that it will grow section by section as you go.

The document is the artifact. From here on, every answer updates `GDD.md` in place.

---

## Step 3 — Run the Guided Interview

Walk the sections **in order**, deepest-core first. For each section: explain its purpose in one line, work the **question bank**, propose concrete options with trade-offs, then **write the section into `GDD.md`** before moving on. Confirm each section with the user ("does this capture it? anything to change before we move on?") so the doc stays a true record.

After the **Core** block (sections 1–4) is locked, **offer the expansion sections** as a menu rather than marching through them — let the user pick what matters for their game and their stage. A jam prototype may stop after Core; a commercial RPG may want all of them.

### Core sections (do these in order, always)

**1. High Concept & Vision**
- One-sentence pitch (the "elevator pitch"). What's the *fantasy* the player gets to live?
- Genre + sub-genre, and the closest 2–3 comparison titles ("X meets Y").
- Why would someone play this over those comparisons? What's the hook / unique twist?
- Target player & platform. Session length (5-min bursts vs. 100-hour epic?).
- Tone in three adjectives.

**2. Design Pillars**
- Distill 3–5 pillars: the load-bearing values every decision serves (e.g. "Tense, deliberate combat", "Discovery over direction", "Every run feels different").
- Each pillar gets a name + one sentence of what it means in practice and what it rules *out*.
- These become the filter for the rest of the document. State that explicitly to the user.

**3. Core Gameplay Loop**
- The moment-to-moment loop: what does the player *do* over and over? (e.g. explore → fight → loot → upgrade → repeat).
- Map the nested loops: second-to-second (controls/feel), minute-to-minute (encounters), session-to-session (meta progression).
- What's the reward at each loop tier, and what creates tension/risk?
- Why is this loop *fun on its own* before any content is added?

**4. Mechanics & Systems**
- Enumerate the systems that power the loop: combat, movement, resources, crafting, economy, progression, etc.
- For each: what it does, how it interacts with other systems, and **which pillar it serves**. Flag any system that serves no pillar.
- Player progression: how does the player grow (skill, gear, narrative, mastery)? Power curve shape?
- Controls / input scheme at a high level.
- Failure & difficulty: what does losing mean? How is challenge tuned?

### Expansion sections (offer as a menu after Core)

**5. Narrative & World** — premise, setting, lore, characters, factions, how story is delivered (cutscene / environmental / emergent), writing tone, and how narrative reinforces the pillars.

**6. Art, Audio & UX** — visual direction & references/mood, character & environment style, UI/UX principles and key screens, audio & music direction, and accessibility (remappable controls, colorblind support, difficulty options).

**7. Content & Level Design** — content types and volume (levels, enemies, items, quests), level/encounter design principles, pacing & difficulty curve, and replayability / endgame.

**8. Production & Business** — scope & milestones, **MVP / vertical-slice definition**, tech stack & engine, team & roles, timeline, risks & mitigations, and (if commercial) monetization model, pricing, and success metrics.

> Keep a running `## Open Questions` section. Whenever a decision is deferred or contested, log it there instead of stalling the interview.

---

## Step 4 — Consistency & Vision Pass

Once the chosen sections are drafted, do a coherence sweep of the whole `GDD.md` and fix or flag:

- **Pillar alignment:** Does every major mechanic/system/feature trace to a pillar? List orphans.
- **Loop integrity:** Do the mechanics actually produce the stated core loop? Any system with no place in the loop?
- **Scope reality check:** Does the feature set fit the stated ambition/constraints from Step 1? Call out scope risk plainly.
- **Contradictions:** Tone, audience, session length, and platform should agree across sections (e.g. "5-minute mobile sessions" vs. "deep 80-hour narrative").
- **Gaps:** Anything a developer would immediately need that's missing.

Present findings as a short list and resolve them with the user. Update `GDD.md`. Bump the doc's own version/changelog line.

---

## Step 5 — Bridge to Development

When the user is ready to build, hand the design off to implementation:

1. Confirm the **MVP / vertical slice** is defined (Step 3 section 8). If not, define it now — the smallest playable build that proves the core loop is fun.
2. Identify the first 1–3 buildable chunks (typically: project skeleton → core loop prototype → one complete vertical slice).
3. For each chunk, invoke the repo's **`create-plan`** skill, passing the relevant GDD sections as context so each plan is grounded in the design. Produce a short, ordered **build roadmap** in the GDD (or a sibling note) that lists these plans in priority order.
4. Hand off. From here `create-plan` / `implement-plan` own execution; the GDD remains the source of truth that those plans reference.

Don't generate code here — this skill produces the design and the roadmap, then delegates the build.

---

## Step 6 — Capture Lessons

If assist-memory is available and building this GDD surfaced a **reusable, non-obvious, durable** insight about *the design or documentation process itself* (not a fact about this one game), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`. Most sessions produce nothing worth saving; silent restraint is correct.

---

## GDD template

```markdown
# <Game Title> — Game Design Document

> **Status:** Draft · **GDD version:** 0.1 · **Last updated:** <date>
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

## 8. Production & Business
> _Optional — not yet designed._

## Build Roadmap
> _Populated by Step 5 (vertical slice → plans)._

## Open Questions
- <tracked deferred decisions>

## Changelog
- <date> — v0.1 — Initial scaffold.
```

---

## Guidelines

- `GDD.md` is the **source of truth**. Update it in place every step; never let the design exist only in chat.
- Lock the Core block (concept → pillars → loop → mechanics) before any expansion section. Refuse to deep-dive art or lore over a still-fuzzy loop — say why.
- Every mechanic, feature, and system must serve a stated pillar. Surface orphans rather than quietly keeping them.
- Propose, don't just transcribe. Offer concrete options, name trade-offs, cite 1–2 reference games, and push back when something fights the core fantasy.
- Prefer a sharp, decisive document over an exhaustive vague one. Park undecided items in `## Open Questions`, not in padded prose.
- Match the user's ambition: a game jam needs Core + a thin slice; a commercial title earns the full expansion set. Don't over-engineer a hobby project's GDD.
- This skill designs and roadmaps; it delegates the actual build to `create-plan` / `implement-plan`.
