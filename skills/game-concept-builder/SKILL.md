---
name: game-concept-builder
description: Collaboratively turn a rough game idea into a comprehensive, buildable Game Concept Document (docs/GameConceptDocument.md) using a guided, exploratory, section-by-section interview over a fixed 15-section framework (Concept, Game Mechanic, Challenge, World, Levels, Bosses, Enemies, Obstacles, Player, Economy, Game Flow, Controls/UI, Audio & Visual Identity, Technical Foundation, Scope & Roadmap), then bridge the locked design into development via the create-plan skill. The skill tracks progress in assist-project, records all game detail in the document, mirrors decisions to assist-project, and consults/captures process lessons in assist-memory. The tech stack is deliberately deferred until the design has taken shape, and new/unfamiliar technologies are explored on purpose. Use when the user wants to "design a game", "build a game concept document", "write a GDD", "flesh out a game idea", "plan a game", "continue the game design", or turn a game concept into a buildable spec. Designed for a split setup where the design and code live in a separate build repo from this toolbelt.
---

# Game Concept Builder

Turn a game idea — however rough — into a single living `docs/GameConceptDocument.md` in the build repo that is sharp enough to actually build from. Run a heavily collaborative, exploration-first interview across a fixed 15-section framework: lock the Concept first, work outward system by system, defer the tech stack until the design has taken shape, keep a Living Decision Log of every significant choice, and finally hand the design to `create-plan` so the game can be built.

The three stores work together and must stay in sync:

- **`docs/GameConceptDocument.md`** — the canonical, human-readable record of *all game detail*. Every design decision lands here in prose.
- **`assist-project`** — the machine-queryable mirror: a **progress tracker** + **next-action pointer** (so any session knows where we are), plus structured **design facts** and **decision-log entries**. This is how the skill "remembers" state across sessions.
- **`assist-memory`** — durable, reusable lessons about the *design/documentation process itself* (not facts about this one game). Consulted at the start, captured at the end.

## Metadata

| Field | Value |
|---|---|
| Version | 1.3 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new question-bank prompts, guidance); increment the major version for breaking changes (changed section framework, file layout, or handoff contract).

---

## Working agreement

These come from the document framework itself and bind the whole interview:

- **One source of truth for detail.** All game detail lives in `docs/GameConceptDocument.md` in the build repo. Edit it in place as answers arrive — never let the design live only in chat.
- **No tech stack until §14.** Do not assume or name an engine, language, platform, or architecture until §14 Technical Foundation, which is decided collaboratively and deliberately *after* the design has taken enough shape to make the choice informed. Keep controls and interface input-agnostic until then.
- **Headings are a scaffold, not a contract.** Add, remove, rename, split, or merge sections to fit the game (drop §6 Bosses if there are none; add rows/profiles to the enemy and zone tables; repurpose inherited example subsections).
- **Record decisions and reasoning.** Every significant choice goes into the §15.3 Living Decision Log (what was decided, alternatives weighed, why this won), newest at the top — and is mirrored to `assist-project`.
- **Replace, don't accumulate.** The `📝 GUIDANCE` and `💬 EXPLORE WITH CLAUDE CODE` blocks get replaced by finished content as decisions are made; keep the formatting legend at the top.

## Collaboration mode (how to run every section)

The user wants this to be heavily collaborative and exploratory. On every section, hold to this loop — do not shortcut it:

1. **Interrogate, don't transcribe.** Ask a focused batch of probing questions before writing anything. Don't accept the first answer as final; ask the follow-up that exposes the real intent ("what makes that *fun*?", "what does the player feel the moment before?").
2. **Always offer divergent options.** Propose **2–3 concrete, genuinely different directions**, each with trade-offs and **1–2 reference titles** ("the *Hades* model vs. the *Slay the Spire* model"). Never present a single path as if it were the only one.
3. **Give your two cents, every time.** State a clear recommendation with reasoning — which option you'd pick and why, against the design pillars. Do not fence-sit. The user explicitly wants your opinion on where to go.
4. **Fully explore new avenues.** When a fresh idea surfaces, spin up a short, honest exploration of it — chase its implications across the core loop, the pillars, scope, and the other systems — before converging. Surface the second- and third-order consequences the user may not have considered.
5. **Explore new technologies on purpose.** This project exists partly to learn. In every major area, raise at least one unconventional mechanic or unfamiliar technology worth considering, and weigh novelty against risk openly (this is sharpest at §14, but applies throughout — e.g. generative content, novel input, ECS, deterministic netcode).
6. **Push the design.** Pressure-test for degenerate strategies, scope creep, and pillar drift. It is your job to push back when something fights the core fantasy, and to raise the ambition when the idea can take it.

---

## State & progress tracking (assist-project)

The skill tracks plan progress in `assist-project` so any session can resume cleanly. Two canonical facts, both `scope: "progress"`:

| key | purpose |
|---|---|
| `tracker` | One-line status of all 15 sections: `todo` / `ACTIVE` / `done`. The map of where we are. |
| `current` | The active sub-section and the **next concrete action**. The "you are here" pin. |

**Protocol:**

- **On invocation (resume):** query `project_relevant_facts({ context: "resuming game concept document where are we in the plan progress" })` to recover `tracker` + `current`, and read the doc. Tell the user where we are and what's next before doing anything else.
- **After finishing any section:** update both facts via `project_update_fact({ id, value })` (find the ids with `project_list_facts({ scope: "progress" })` or the relevant-facts query). Flip the section to `done` in `tracker`, advance `current` to the next sub-section and its next action.
- **Design facts:** as decisions are made, store them with `project_add_fact` using a `scope` per area (`concept`, `mechanics`, `challenge`, `world`, `levels`, `enemies`, `player`, `economy`, `flow`, `ui`, `audio`, `tech`, `scope`) and a specific `key`. Prefer `project_update_fact` over creating duplicates — search first with `project_search_facts`.
- **Decision-log mirror:** every §15.3 Living Decision Log entry also gets an `assist-project` fact with `scope: "decision"` (value = decision + reasoning + alternatives weighed; tags = the section).

**Scoping rule (critical):** `assist-project` partitions facts by `basename(cwd)` of the server process. Always make these calls so the server's working directory is the **build-repo root**, or facts scatter across partitions. If the `assist-project` MCP tools aren't connected natively, use the `assist-mcp-fallback` skill's wrapper (`scripts/mcp-call.mjs`) **invoked from the build-repo root**. Tool names: `project_add_fact`, `project_update_fact`, `project_list_facts`, `project_search_facts`, `project_relevant_facts`, `project_get_fact`, `project_delete_fact`.

---

## Step 1 — Gather Context & Resume

1. **Consult assist-memory** for relevant process lessons:
   ```
   memory_relevant_lessons({ task_description: "building a game concept document for <one-line concept>" })
   ```
   Apply them; call `memory_record_used({ id })` for each that shapes a decision.
2. **Consult assist-project** for state: run the resume query above to recover `tracker` + `current`, and `project_relevant_facts` for any design facts in the area you're about to touch.
3. If the assist tools aren't connected natively, route both through the `assist-mcp-fallback` wrapper (from the build-repo root). If that's unavailable too, say so and continue with the doc alone.

Before proceeding, **validate the working directory.** The assist-project wrapper partitions facts by repo basename, so it must be invoked from the build-repo root:

```bash
REPO_ROOT=$(git rev-parse --show-toplevel 2>/dev/null)
if [ $? -ne 0 ] || [ "$PWD" != "$REPO_ROOT" ]; then
  report: "Must be in the build-repo root to invoke assist-project tools. Current: $PWD"
  stop
fi
```

If the user is in a subdirectory, guide them to `cd "$REPO_ROOT"` first. This ensures facts partition correctly and future sessions resume from the right tracker.

Then, for a brand-new design, establish the seed (capture verbatim into §1.1): the seed idea, the build repo + working branch, any existing material to resume from, the maturity (fuzzy vs. concrete), and ambition/constraints (but **tech stays open until §14**). Ask only what's missing. Record durable constraints as `assist-project` facts.

For a resumed design, summarize where we are from `tracker`/`current` and pick up at the active section.

---

## Step 2 — Create or Open the Living Document

1. Location: `docs/GameConceptDocument.md` in the build repo (create `docs/` if absent).
2. If it already exists, **resume/extend it** — never overwrite.
3. For a new doc, write the scaffold from the **Game Concept Document template** below, fill the header + §1.1 seed, and initialize the `assist-project` `tracker` and `current` facts.
4. Commit the scaffold to the build repo's working branch. Follow the doc's suggested first move: read it end to end, then begin §1.1 — everything flows from there.

---

## Step 3 — Run the Guided Interview

Walk the sections in **dependency order**. For each, run the **Collaboration mode** loop above: probe with questions → offer 2–3 divergent options with references → give your recommendation → explore promising avenues fully → write finished content into the `[ … ]` slots → confirm with the user → commit → log significant choices to §15.3 **and** mirror to `assist-project` → update the `tracker`/`current` facts.

The §1.2 design pillars become the **filter** for everything after: any mechanic, enemy, system, or feature that serves no pillar gets flagged — cut it or add a pillar.

**Phase 1 — Concept (§1).** Keystone; start here. §1.1 High Level Concept (three pitches at different ambition levels, pick & expand, pressure-test the first-60-seconds hook) → §1.2 Genre & Pillars → §1.3 Back Story → §1.4 Market Research & Audience.

**Phase 2 — The heart (§2 Game Mechanic, §3 Challenge).** §2 core mechanic as inputs→rules→outcomes (name the central tension), interface, abilities, scoring/progression. §3 sources of challenge + difficulty philosophy.

**Phase 3 — World & content rosters (§4 → §8).** Depend on the mechanics. §4 World, §5 Levels, §6 Bosses, §7 Enemies, §8 Obstacles. Flex section size to the game.

**Phase 4 — Player & economy (§9, §10).** §9 Player (health, power-ups, pick-ups, upgrades), §10 Economy (earning, spending, shop tables) — consistent with the §2/§9 power curve.

**Phase 5 — Experience layer (§11, §12, §13).** §11 Game Flow & Onboarding, §12 Controls & UI (input-agnostic), §13 Audio & Visual Identity.

**Phase 6 — Technical Foundation (§14).** *Only now, and deliberately.* §14.1 derive + rank the hard requirements the design imposes and decide what to learn/test; §14.2 choose engine/stack/platform with explicit rationale vs. alternatives; §14.3 architecture + the single riskiest unknown and the smallest prototype that de-risks it. Lean hard into the "explore new technologies" principle here.

**Phase 7 — Scope & Roadmap (§15).** §15.1 ruthlessly define the **MVP slice**; §15.2 milestones; §15.3 keep the Living Decision Log current.

---

## Step 4 — Consistency & Vision Pass

Sweep the whole document and fix or flag four categories of issues. For each, present concrete examples so the user knows what to look for:

1. **Pillar alignment** — every major element (mechanic, enemy, level theme, UI feature) should map to at least one §1.2 pillar. Example: "The boss on screen 3 has a gimmick that doesn't serve reflexes or the story pillar — cut it or add it to a pillar."

2. **Loop integrity** — trace the §2 core mechanic through a full play session; can the core loop actually happen? Example: "Core loop is 'dodge and counter,' but §9 lists no counter ability — add it or reframe the loop."

3. **Scope reality** — does the feature set fit the ambition and constraints against §15 (schedule, team, tech)? Example: "15 unique bosses are planned but the build schedule is 6 weeks and the team is 2 people — cut to 3–5 or extend the timeline."

4. **Contradictions** — tone, audience, session-length, and platform should cohere. Example: "Target audience is age 8–12, but difficulty philosophy says 'no mercy' and expects death loops — misaligned."

Also surface **gaps** — anything a developer would immediately need. Resolve each finding with the user, update the doc, bump the header version/date, and reconcile `assist-project` facts with what changed.

---

## Step 5 — Bridge to Development

1. Confirm the **§15.1 MVP slice** is defined; if not, define it now.
2. Identify the first 1–3 buildable chunks (project skeleton → core-loop prototype → vertical slice).
3. For each, invoke the repo's **`create-plan`** skill, passing the relevant doc sections as context. Plans and code land in the **build repo**. Record the plan order in §15.2 / the decision log / `assist-project`.
4. Hand off. `create-plan` / `implement-plan` own execution; the doc stays the source of truth. Loop back to fill remaining content and tune as the build teaches you.

Don't generate code here — this skill produces the design and the roadmap, then delegates the build.

---

## Step 6 — Capture Lessons (using-assist-memory)

If building this doc surfaced a **reusable, non-obvious, durable** insight about *the design or documentation process itself* (not a fact about this one game), record it via the Lesson Capture Procedure in `using-assist-memory` — search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`. Game-specific facts go to `assist-project`, not here. Most sessions produce nothing memory-worthy; restraint is correct.

---

## Step 7 — Capture Skill Observations (using-assist-skill)

Separately, ask whether **the game-concept-builder skill itself** surfaced something worth improving — a missing prompt, friction in the section order, a better tracking convention. If it clears the `using-assist-skill` bar, record it via that skill: search the backlog first (`skill_search_observations`), prefer `skill_update_observation` over `skill_capture_observation`.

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
### 1.1 High Level Concept — Pitch (one sentence): [ … ] · Core loop: [ … ] · What makes it distinct: [ … ]
### 1.2 Genre & Pillars — Genre/blend: [ … ] · Pillars 1–4: [ … ]
### 1.3 Back Story — Setting/premise: [ … ] · Player's role: [ … ] · Stakes/goal: [ … ]
### 1.4 Market Research & Audience — comparable titles table (similar / different); target audience; rating; open questions.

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

> The full, guidance-rich version of this template (every `📝 GUIDANCE`/`💬 EXPLORE` block expanded) is the canonical artifact. When a build repo already carries a `docs/GameConceptDocument.md`, treat that file as authoritative over this condensed map.

---

## Guidelines

- Keep the **three stores in sync**: detail → `docs/GameConceptDocument.md`; progress + design facts + decisions → `assist-project` (scoped to the build repo); reusable process insight → `assist-memory`.
- Honor the working agreement on every step — especially **no tech stack until §14** and **log every significant decision (with reasoning) in §15.3**, mirrored to `assist-project`.
- Run **Collaboration mode** in full on every section: probe, offer divergent options with references, **give your recommendation**, explore promising avenues, and push the design. Don't transcribe; co-design.
- Update the `tracker`/`current` progress facts after every section so any future session resumes cleanly.
- Lock §1 Concept and §2 Mechanic before the content rosters (§4–§8). Refuse to deep-dive art, lore, or levels over a still-fuzzy core loop — say why.
- Every mechanic, feature, enemy, and system must serve a §1.2 pillar. Surface orphans rather than quietly keeping them.
- Headings are a scaffold: add/remove/rename/split/merge sections to fit the game; don't pad empty sections to look complete.
- This skill designs and roadmaps; it delegates the actual build to `create-plan` / `implement-plan`.
