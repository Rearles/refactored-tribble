---
name: skill-creator
description: Creates a new folder underneath the skills/ folder with the name provided by the user and includes the required SETUP.md and SKILL.md files. Use when the user asks to "create a skill", "make a new skill", "scaffold a skill", or wants to author a new Claude skill that matches this repo's conventions.
---

# Skill Creator

Scaffold a new skill under `skills/<name>/` with a conventions-compliant `SKILL.md` and `SETUP.md`, then interview the user to flesh out the steps so the new skill is usable — not just a stub.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context

First, query assist-memory for relevant lessons:

```
memory_relevant_lessons({
  task_description: "authoring a new Claude skill named <name>"
})
```

Apply returned lessons to how you scaffold and word the skill. Call `memory_record_used({ id })` for each lesson that shapes your decisions.

Then resolve these questions about the skill being created. Read 1–2 existing skills in `skills/` first as live examples (e.g. `create-plan`, `audit-memory`) so the new skill matches house style:

- **Name:** What is the skill's folder name? Must be `kebab-case` (lowercase, hyphen-separated). This becomes both the directory `skills/<name>/` and the `name:` frontmatter field — they must match.
- **Purpose:** One sentence — what does the skill do?
- **Trigger:** When should Claude invoke it? (the phrases/intent that activate it)
- **Steps:** What is the ordered procedure the skill runs?
- **assist-memory:** Does it read and/or write lessons? (most task skills query `memory_relevant_lessons` at the start)
- **assist-skill integration:** Does the skill capture observations at the end? (most task skills should have a closing `using-assist-skill` step)
- **Outputs:** What artifacts does it produce (files, commits, edits)?

If the user gave only a name and description, **ask 1–3 targeted questions** to pin down the trigger, the steps, and the outputs before writing. One round of questions upfront beats a vague, unusable skill.

---

## Step 2 — Validate the Name

Before creating anything:

1. **Format:** Reject names that aren't `kebab-case`. Lowercase the input, replace spaces and non-alphanumerics with `-`, collapse repeated `-`, strip leading/trailing `-`. Confirm the normalized name with the user if it changed.
2. **Collision:** Check `skills/<name>/` does not already exist. If it does, stop and ask whether to edit the existing skill instead of overwriting it.

---

## Step 3 — Create the Folder and Base Files

Create `skills/<name>/` and write both required files from the templates below.

### SKILL.md template

```markdown
---
name: <name>
description: <one-to-three sentences. Lead with what it does, then "Use when the user…" with the trigger phrases.>
---

# <Title Case Name>

<One-sentence summary of what the skill produces or does.>

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | <ISO 8601 date, e.g. 2026-05-29> |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — <First step>

<Instructions. If the skill consults assist-memory, make this a memory_relevant_lessons query.>

---

## Step 2 — <Next step>

<Instructions.>

---

## Step N — Capture Skill Observations (using-assist-skill)

<Closing step for any task skill: after the work, ask whether the skill itself showed something worth improving; if it clears the using-assist-skill bar, capture or refine an observation (search first to dedup). Mirrors the assist-memory capture step.>

---

## Guidelines

- <Durable rules, gotchas, and constraints that apply across all steps.>
```

### SETUP.md template

```markdown
# Activating this skill

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |

A skill only becomes active when it lives in a directory Claude Code scans for skills. The copy in this repo (`skills/<name>/`) is the **source of truth** — it is not active on its own. Activate it by symlinking it into a discovery path so edits in the repo take effect immediately.

## Claude Code

Two scopes:

- **Personal** (available in every project on this machine): `~/.claude/skills/`
- **Project** (available to anyone with this repo checked out): `<repo>/.claude/skills/`

### Symlink it (personal scope)

From the repo root:

\`\`\`bash
mkdir -p ~/.claude/skills
ln -s "$(pwd)/skills/<name>" ~/.claude/skills/<name>
\`\`\`

Verify:

\`\`\`bash
ls -l ~/.claude/skills/<name>   # should show the symlink → repo path
\`\`\`

Because it's a symlink, editing `skills/<name>/SKILL.md` in the repo updates the live skill immediately — no copy step needed.

### Confirm Claude Code sees it

In a Claude Code session, run `/skills` (or check the skills list). `<name>` should appear with its description. If it doesn't:

- Confirm the symlink target points at the folder, not the `.md` file.
- Confirm `SKILL.md` frontmatter is valid YAML with `name` and `description` fields.
- Restart the Claude Code session so it re-scans skills at startup.

## What the skill produces

<Describe the artifacts the skill creates and where they live.>
```

---

## Step 4 — Flesh Out the Steps

Replace the template placeholders with the real procedure gathered in Step 1:

- Write each step as an imperative, ordered instruction — match the `## Step N — <Verb phrase>` heading style used across this repo's skills.
- Separate steps with `---` rules.
- If the skill reads lessons, make Step 1 a `memory_relevant_lessons` call and record usage; if it writes lessons, end with a capture step referencing `using-assist-memory`.
- Always give the skill a closing **Capture Skill Observations (using-assist-skill)** step that mirrors the assist-memory capture — so observations about the skill itself get recorded, not just lessons about the work.
- End every SKILL.md with a `## Guidelines` section of durable rules.
- Keep the `description:` frontmatter trigger-rich — it is what Claude matches on to decide whether to invoke the skill.

---

## Step 5 — Validate

Confirm the scaffold is correct before reporting done:

1. `skills/<name>/SKILL.md` and `skills/<name>/SETUP.md` both exist.
2. `SKILL.md` frontmatter is valid YAML and `name:` exactly matches the folder name.
3. The `description:` includes both what the skill does and when to use it.
4. No leftover `<placeholder>` tokens remain in either file.

---

## Step 6 — Offer to Activate

Check whether skill symlinking is handled automatically:

- If `.claude/scripts/session-start.sh` exists and contains `~/.claude/skills`, inform the user:
  "This repo auto-symlinks skills via session-start.sh. `<name>` will be active on the next session start — no manual step needed. Restart your Claude Code session to pick it up now."
- Otherwise, offer the manual symlink as before:
  "Activate it now (symlink into ~/.claude/skills/)? [yes / no]"
  On **yes**, run the symlink command from SETUP.md and verify with `ls -l`.

---

## Step 7 — Capture Authoring Lessons

Close the assist-memory loop: Step 1 consulted the store, so feed durable insights back. If creating this skill surfaced a **reusable, non-obvious, durable** insight about *how to author good skills* (not a fact about this one skill), record it via the canonical Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, then prefer `memory_update_lesson` over `memory_add_lesson`.

Examples of capture-worthy authoring lessons:
- A `description:` must lead with what the skill does, then its trigger phrases — that field is what Claude matches on to decide whether to invoke the skill.
- Skills are inert until symlinked into a discovery path; always offer to activate or the user is confused when the new skill doesn't appear.

Most skill-creations produce **nothing** worth saving — you already knew the conventions. Silent restraint is correct and expected; only the occasional genuinely-new insight clears the bar.

---

## Step 8 — Capture Skill Observations (using-assist-skill)

Separately from any *authoring lesson* (Step 7), ask whether **the skill-creator skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- The folder name and the `name:` frontmatter field must always match — they are the skill's identity.
- Never overwrite an existing skill folder without explicit confirmation.
- A skill is the *source*; it is not active until symlinked into a discovery path — always surface this so the user isn't confused when the new skill doesn't appear.
- Don't ship stub steps. If the user can't yet articulate the procedure, ask questions rather than emitting empty `## Step N` placeholders.
- Match the house style of existing skills (Metadata table, `---` separators, `## Guidelines` footer) so the suite stays consistent.
