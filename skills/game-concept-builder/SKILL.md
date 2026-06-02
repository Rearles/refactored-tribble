---
name: game-concept-builder
description: Collaboratively turn a rough game idea into a comprehensive, buildable Game Concept Document (docs/GameConceptDocument.md) using a guided, exploratory, section-by-section interview over a fixed 15-section framework (Concept, Game Mechanic, Challenge, World, Levels, Bosses, Enemies, Obstacles, Player, Economy, Game Flow, Controls/UI, Audio & Visual Identity, Technical Foundation, Scope & Roadmap), then bridge the locked design into development via the create-plan skill. The tech stack is deliberately deferred until the design has taken shape. Use when the user wants to "design a game", "build a game concept document", "write a GDD", "flesh out a game idea", "plan a game", or turn a game concept into a buildable spec. Designed for a split setup where the design and code live in a separate build repo from this toolbelt.
---

# Game Concept Builder

Turn a game idea — however rough — into a single living `docs/GameConceptDocument.md` in the build repo that is sharp enough to actually build from. Run a collaborative, exploratory interview across a fixed 15-section framework: lock the Concept first, work outward system by system, defer the tech stack until the design has taken shape, keep a Living Decision Log of every significant choice, and finally hand the design to `create-plan` so the game can be built.

## Metadata

| Field | Value |
|---|---|
| Version | 1.1 |
| Updated | 2026-06-02 |

Versioning: increment the minor version for additive changes (new question-bank prompts, guidance); increment the major version for breaking changes (changed section framework, file layout, or handoff contract).

---

## Working agreement

These come from the document framework itself and bind the whole interview:

- **One source of truth.** Everything lives in `docs/GameConceptDocument.md` in the build repo. Edit it in place as answers arrive — never let the design live only in chat.
- **No tech stack until §14.** Do not assume or name an engine, language, platform, or architecture until §14 Technical Foundation, which is decided collaboratively and deliberately *after* the design has taken enough shape to make the choice informed. Keep controls and interface input-agnostic until then.
- **Headings are a scaffold, not a contract.** Add, remove, rename, split, or merge sections to fit the game (drop §6 Bosses if there are none; add rows/profiles to the enemy and zone tables; repurpose inherited example subsections).
- **Record decisions and reasoning.** Every significant choice goes into the §15.3 Living Decision Log (what was decided, alternatives weighed, why this won), newest at the top — and is mirrored to `assist-project` facts so future sessions inherit context.
- **Replace, don't accumulate.** The `📝 GUIDANCE` and `💬 EXPLORE WITH CLAUDE CODE` blocks get replaced by finished content as decisions are made; keep the formatting legend at the top.
- **Collaborative and exploratory, not extractive.** Don't just transcribe. Work the `💬 EXPLORE` prompts: propose concrete strawmen, name trade-offs, cite 1–2 reference titles, and push back when something fights the core fantasy or a design pillar.
- **Specific beats exhaustive.** A sharp, decisive doc beats a vague, padded one. Park undecided items in the relevant "Open questions & decisions" line, not in filler prose.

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

- **The seed idea:** What is the game, in the user's own words? (one or two sentences — capture verbatim into §1.1)
- **Build repo:** Which repository holds the design doc and the eventual code? This skill assumes the design lives in a separate build repo from this toolbelt; confirm the repo and working branch.
- **Existing material:** Is there a prior concept doc, notes, or a prototype to read first? If a `docs/GameConceptDocument.md` already exists, **resume/extend it** — do not overwrite.
- **Maturity:** Fuzzy (just a vibe) or concrete (mechanics already in mind)? Sets how hard Step 3 leans on proposing vs. eliciting.
- **Ambition & constraints:** Solo hobby, game jam, or commercial? Hard constraints (deadline, no-budget art, team size)? Note these for §1, §3, and §15 — but remember the **tech stack stays open until §14**.

Ask only what's missing — don't re-ask anything the user already volunteered. Record durable constraints as `assist-project` facts so later sessions inherit them:

```
project_set_fact({ scope: "game", key: "<e.g. ambition-tier>", value: "<decision + reason>" })
```

---

## Step 2 — Create the Living Document

1. Location: default to `docs/GameConceptDocument.md` in the build repo. Create the `docs/` folder if absent.
2. If the doc already exists, **stop and offer to resume/extend** rather than overwrite.
3. Write the scaffold using the **Game Concept Document template** below. Fill the title/author/date header and capture the seed idea into §1.1 immediately; leave the rest as the framework's GUIDANCE/EXPLORE blocks and `[ … ]` placeholders so the structure is visible from the start.
4. Commit the scaffold to the build repo's working branch. Then follow the doc's own **suggested first move**: read it end to end, then begin filling §1.1 High Level Concept — everything flows from there.

From here on, every answer updates `docs/GameConceptDocument.md` in place.

---

## Step 3 — Run the Guided Interview

Walk the sections in **dependency order**. For each: state its GUIDANCE in one line, work its `💬 EXPLORE` prompts with concrete proposals and reference titles, replace the `[ … ]` slots with finished content, confirm with the user ("does this capture it? anything to change before we move on?"), commit, and log any significant choice in §15.3.

The design pillars from §1.2 become the **filter** for everything after: any mechanic, enemy, system, or feature that serves no pillar gets flagged — cut it or add a pillar.

**Phase 1 — Concept (§1).** The keystone; start here.
- §1.1 High Level Concept — three pitches at different ambition levels, pick & expand the strongest; pressure-test the first-60-seconds hook.
- §1.2 Genre & Pillars — 3–4 pillars as tie-breakers.
- §1.3 Back Story — just enough fiction to make the mechanics feel inevitable.
- §1.4 Market Research & Audience — 2–3 comparables (similar/different), target audience, rating.

**Phase 2 — The heart (§2 Game Mechanic, §3 Challenge).**
- §2 Core mechanic as inputs→rules→outcomes (name the central tension), interface, player abilities, scoring & progression feedback.
- §3 Sources of challenge (categories) and difficulty philosophy (scaling + fairness). Detailed rosters come later.

**Phase 3 — World & content rosters (§4 → §8).** These depend on the mechanics.
- §4 World (area types, connectivity, zones/biomes), §5 Levels (authored/procedural/hybrid, pacing, advancing, per-zone breakdown), §6 Bosses (conventions + roster), §7 Enemies (stats overview table + profiles), §8 Obstacles (non-enemy hazards). Flex section size to the game.

**Phase 4 — Player & economy (§9, §10).**
- §9 Player (health, power-ups, pick-ups, upgrades screen), §10 Economy (earning, spending, shop/acquisition tables) — keep consistent with the §2/§9 power curve.

**Phase 5 — Experience layer (§11, §12, §13).**
- §11 Game Flow & Onboarding (tutorial, challenge scaling, session loop & win condition), §12 Controls & UI (input-agnostic actions, menus, HUD, camera, screens), §13 Audio & Visual Identity (art direction, VFX, SFX, music).

**Phase 6 — Technical Foundation (§14).** *Only now, and deliberately.*
- §14.1 derive the hard requirements the tech must satisfy from the design above, rank them, and decide what you want to learn/test; §14.2 choose engine/stack/platform with explicit rationale vs. alternatives considered; §14.3 high-level architecture + the single riskiest unknown and the smallest prototype that de-risks it.

**Phase 7 — Scope & Roadmap (§15).**
- §15.1 ruthlessly define the **MVP slice** (the minimum mechanics + one enemy + one space that proves the loop is fun) and what's deferred; §15.2 milestones; §15.3 keep the Living Decision Log current.

---

## Step 4 — Consistency & Vision Pass

Once the chosen sections are drafted, sweep the whole document and fix or flag:

- **Pillar alignment:** Does every major mechanic/system/feature/enemy trace to a §1.2 pillar? List orphans.
- **Loop integrity:** Do the §2 mechanics actually produce the stated core loop? Any system with no place in it?
- **Scope reality check:** Does the feature set fit the stated ambition/constraints? Call out scope risk plainly against §15.
- **Contradictions:** Tone, audience, session length, and (once chosen) platform agree across sections.
- **Gaps:** Anything a developer would immediately need that's missing.

Present findings as a short list, resolve them with the user, update the doc, and bump the version/date in the header.

---

## Step 5 — Bridge to Development

When the user is ready to build:

1. Confirm the **§15.1 MVP slice** is defined. If not, define it now — the smallest playable build that proves the core loop is fun.
2. Identify the first 1–3 buildable chunks (typically: project skeleton → core-loop prototype → one complete vertical slice).
3. For each chunk, invoke the repo's **`create-plan`** skill, passing the relevant doc sections as context so each plan is grounded in the design. Plans and code land in the **build repo**. Record the resulting plan order in §15.2 milestones / the Living Decision Log.
4. Hand off. From here `create-plan` / `implement-plan` own execution; `docs/GameConceptDocument.md` stays the source of truth those plans reference. Loop back to fill remaining content sections and tune as the build teaches you.

Don't generate code here — this skill produces the design and the roadmap, then delegates the build.

---

## Step 6 — Capture Lessons (using-assist-memory)

If assist-memory is available and building this doc surfaced a **reusable, non-obvious, durable** insight about *the design or documentation process itself* (not a fact about this one game), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`. Most sessions produce nothing worth saving; silent restraint is correct.

---

## Step 7 — Capture Skill Observations (using-assist-skill)

Separately, ask whether **the game-concept-builder skill itself** surfaced something worth improving — a missing question-bank prompt, friction in the section order, an optimization. If it clears the `using-assist-skill` bar (about the skill not the game, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Game Concept Document template

Scaffold `docs/GameConceptDocument.md` from this framework. It is deliberately guidance-rich: each section carries `📝 GUIDANCE` (what belongs here) and `💬 EXPLORE WITH CLAUDE CODE` (a prompt to work through together), and `[ … ]` slots to fill. Replace guidance with finished content as decisions are made; keep the legend.

```markdown
# [GAME TITLE] — Game Concept Document

**Author:** [ … ]  
**Studio:** [ … ]  
**Version:** 0.1 · Draft · <date>

## How to Read This Template
Formatting legend — `📝 GUIDANCE:` what belongs here · `💬 EXPLORE WITH CLAUDE CODE:` a prompt to work through together · `[ … ]` an open decision · plain text is finished content.
Working agreement: the tech stack is intentionally undecided until §14; headings are a scaffold, not a contract (add/remove/rename/split/merge); record every significant decision and its reasoning. Suggested first move: read end to end, then fill §1.1 — everything flows from there.

## Table of Contents
1. Concept · 2. Game Mechanic · 3. Challenge · 4. World · 5. Levels · 6. Bosses · 7. Enemies · 8. Obstacles · 9. Player · 10. In-Game Economy & Currency · 11. Game Flow & Onboarding · 12. Controls & User Interface · 13. Audio & Visual Identity · 14. Technical Foundation *(intentionally left open)* · 15. Scope & Roadmap

## 1. Concept
### 1.1 High Level Concept
Pitch (one sentence): [ … ] · Core loop: [ … ] · What makes it distinct: [ … ]
### 1.2 Genre & Pillars
Genre/blend: [ … ] · Pillar 1–4: [ … ]
### 1.3 Back Story
Setting/premise: [ … ] · Player's role: [ … ] · Stakes/goal: [ … ]
### 1.4 Market Research & Audience
Comparable titles table (similar / different); target audience; intended rating; open questions.

## 2. Game Mechanic
### 2.1 Core Mechanic — core interaction (inputs→rules→outcomes) + central tension.
### 2.2 Interface — info on screen; instant vs. on-demand readability.
### 2.3 Player Abilities — primary / secondary / limited-unlockable.
### 2.4 Scoring & Progression Feedback — how measured; rewards for strong play; open questions.

## 3. Challenge
### 3.1 Sources of Challenge — adversaries / environmental / pressure systems.
### 3.2 Difficulty Philosophy — scaling approach; fairness & safety mechanisms.

## 4. World
### 4.1 Terrain & Areas — area types & purpose; how they connect.
### 4.2 Environments — zone/biome table (theme, gameplay role); add/remove freely.

## 5. Levels
### 5.1 Structure & Generation — authored/procedural/hybrid; building blocks & assembly rules.
### 5.2 Pacing of Challenge — how challenge is introduced and intensified.
### 5.3 Advancing — how the player progresses; gates/branching.
### 5.4 Zone / Level Breakdown — one block per major space (identity, encounters, unique rules, connectivity); duplicate as needed.

## 6. Bosses
### 6.1 Boss Conventions — shared rules (damage, telegraphs, phases, feedback). (Cut section if no bosses.)
### 6.2 Boss Roster — per boss: role, behavior & gimmick, intended counterplay, stats/tuning.

## 7. Enemies
### 7.1 Enemy Stats Overview — balancing table (health, damage, reward, behavior/role).
### 7.2 Enemy Profiles — per enemy: distinct role, movement & behavior, attack/threat, stats.

## 8. Obstacles
Per obstacle: what it is & where it appears; effect on the player; how to avoid/disarm/use it.

## 9. Player
### 9.1 Health Mechanics — starting health & changes; healing & death rules.
### 9.2 Power-ups — temporary boosts: effect, duration/trigger, acquisition.
### 9.3 Pick-ups — health pickups; special pickup(s) (effect, when worth using, acquisition).
### 9.4 Upgrades Screen — body/core, health-bar, speed upgrades; progression-economy open questions.

## 10. In-Game Economy & Currency
### 10.1 Earning — sources of income & yields; scaling.
### 10.2 Spending — sinks; price scaling vs. income.
### 10.3 Shop / Acquisition Tables — per category (weapons, consumables, …): item / effect / cost.

## 11. Game Flow & Onboarding
### 11.1 Tutorial — what is taught, in what order, how (teach through play).
### 11.2 Challenge Scaling — what scales and what triggers it (ties to §3).
### 11.3 Session Loop & Game Flow — session loop; path to completion / win condition.

## 12. Controls & User Interface  (keep input-agnostic until §14)
### 12.1 Controls — actions to bind (device-agnostic); bindings deferred to §14.
### 12.2 Menus — structure & navigation.
### 12.3 HUD — elements & priority (cross-ref §2.2).
### 12.4 Camera — perspective & behavior.
### 12.5 Screens — settings, summary, play, level select, engagement prompts; adapt the list.

## 13. Audio & Visual Identity
### 13.1 Art Direction — visual style & mood; references/touchstones.
### 13.2 Visual Effects — player feedback; enemy/object feedback.
### 13.3 Sound Effects — inventory by event.
### 13.4 Music — per-context table (mood/direction; specific tracks once chosen).

## 14. Technical Foundation
> ⚠️ Intentionally left open. Decide engine/language/platform/architecture collaboratively, only after the design above has taken shape. Do not fill in by default.
### 14.1 Decision Criteria — hard requirements the tech must satisfy (ranked); what to explore/learn; constraints.
### 14.2 Engine / Stack — TO BE DECIDED — engine/framework, language(s), platform(s), rationale vs. alternatives.
### 14.3 Architecture & Risks — high-level architecture; top risks + how to de-risk (smallest validating prototype).

## 15. Scope & Roadmap
### 15.1 Minimum Viable Slice — what the MVP must include; what is explicitly deferred.
### 15.2 Milestones — Prototype → Vertical slice → Content build → Polish & ship.
### 15.3 Living Decision Log — dated table, newest at top: decision & reasoning (alternatives weighed, why this won).
```

> The full, guidance-rich version of this template (with every `📝 GUIDANCE` and `💬 EXPLORE` block expanded) is the canonical artifact. When a build repo already carries a `docs/GameConceptDocument.md`, treat that file as authoritative over this condensed map.

---

## Guidelines

- `docs/GameConceptDocument.md` is the **source of truth**, living in the **build repo**, not this toolbelt. Update it in place every step; never let the design exist only in chat.
- Honor the working agreement above on every step — especially **no tech stack until §14** and **log every significant decision (with reasoning) in §15.3**, mirrored to `assist-project`.
- Lock the §1 Concept and §2 Mechanic before the content rosters (§4–§8). Refuse to deep-dive art, lore, or levels over a still-fuzzy core loop — say why.
- Every mechanic, feature, enemy, and system must serve a §1.2 pillar. Surface orphans rather than quietly keeping them.
- Headings are a scaffold: add/remove/rename/split/merge sections to fit the game; don't pad empty sections to look complete.
- Propose, don't just transcribe. Work the `💬 EXPLORE` prompts with concrete options, trade-offs, and 1–2 reference games; push back when something fights the core fantasy.
- This skill designs and roadmaps; it delegates the actual build to `create-plan` / `implement-plan`.
