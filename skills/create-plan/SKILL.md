---
name: create-plan
description: Create a structured, comprehensive, and extensive implementation plan for a coding task, feature, or bug fix. Use when the user asks to "create a plan", "make a plan", "plan out", or wants to break down a task into trackable steps before implementation begins. Each step is structured to minimize Claude token usage and maximize execution efficiency.
---

# Create Plan

Produce a `.plan.md` file that breaks work into ordered, atomic todos — each specific enough to execute without re-deriving context, each lean enough to avoid wasted tokens.

## Metadata

| Field | Value |
|---|---|
| Version | 1.3 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context

First, query assist-memory for relevant lessons:

```
memory_relevant_lessons({
  task_description: "<one sentence describing the task>"
})
```

Apply returned lessons to the plan structure. Call `memory_record_used({ id })` for each lesson that shapes your decisions.

Before writing anything, resolve these five questions:

- **Goal:** What is the user trying to accomplish? (one sentence)
- **Type:** `feature` | `bugfix` | `refactor` | `migration`
- **Repo/project:** Which codebase, branch, or monorepo package?
- **Affected surface:** Which files, modules, classes, functions, or DB tables?
- **Constraints:** Existing patterns, naming conventions, forbidden approaches?

Read the relevant files now — not during execution. Each todo must be self-contained; the executor should not need to re-derive context from scratch.

If reading files doesn't answer all five questions, **ask 1–2 targeted clarifying questions** before proceeding. One round of questions upfront is cheaper than correcting a mis-scoped plan later. Do not guess at ambiguous requirements.

---

## Step 2 — Decompose Into Todos

Break the work into **5–15 atomic, ordered todos**. Each todo must satisfy all five properties:

| Property | Rule |
|---|---|
| **Atomic** | Completable in one focused coding session; no branching decisions mid-step |
| **Actionable** | Starts with a verb: `Add`, `Update`, `Create`, `Fix`, `Refactor`, `Test`, `Delete`, `Move` |
| **Specific** | References exact file paths, class/method/function names, or schema identifiers |
| **Ordered** | Dependencies first; no step assumes a later step is complete |
| **Token-lean** | Contains only what is needed to execute; rationale goes in `## Notes` |

**Token optimization rules for todo text:**
- Use file paths, not descriptions of where a file lives
- Name the exact symbol to change, not why it exists
- Omit "because…" / "so that…" clauses — put rationale in `## Notes`
- Keep each todo under 15 words
- If a step needs a long explanation, it is two steps, not one

**If decomposition yields more than 15 steps**, stop and propose splitting into two plans before writing any file. Name the split point and the two plan titles, then ask the user which to tackle first. Before stopping, preserve already-gathered context (file paths, findings, constraints) in the `## Notes` of the first child plan draft so it isn't lost if the conversation ends.

### Type-specific starter shapes

Enforce these structural requirements based on `type`:

| Type | Required first todo | Required last todo |
|---|---|---|
| `bugfix` | `Reproduce` — add a failing test or repro script | `Test` — convert the repro into a regression test |
| `migration` | `Audit` — list all affected rows/files before changing | `Rollback` — document or script the undo path |
| `refactor` | `Map` — identify leaf dependencies before touching shared code | `Verify` — confirm behaviour unchanged (tests green) |
| `feature` | *(no constraint)* | `Test` — add tests covering the new behaviour |

---

## Step 3 — Write the Plan File

1. **Slug:** Lowercase the task description; replace spaces and all non-alphanumeric characters with `-`; collapse consecutive `-` into one; strip leading and trailing `-`. Example: `add-email-validation-to-user-registration`
2. **Hash:** Run `echo "$(date +%s)$$" | shasum -a 256 | cut -c1-8` to generate an 8-char lowercase hex string. (`shasum -a 256` works on both macOS and Linux; `sha256sum` is Linux-only. The `$$` PID reduces same-second collision risk.)
3. **Scan `.plans/`** for existing plans whose title or slug overlaps with this task. If one is found, offer to extend it instead of creating a duplicate. Reference it in `related:` if creating a new plan anyway.
4. **Create `.plans/`** in the repo root if it does not exist.
5. **Write** `.plans/<slug>_<hash>.plan.md` using the template below.
6. **Commit the plan file:**
   ```bash
   git add .plans/<slug>_<hash>.plan.md
   git commit -m "Create plan: <title>"
   ```
   For shared/team repos, commit `.plans/` so collaborators can see it. For personal scratch work where plans shouldn't be tracked, add `.plans/` to `.gitignore` instead.

### Plan file template

```markdown
---
title: "<one-sentence task description>"
type: "<feature | bugfix | refactor | migration>"
created: "<ISO 8601 date, e.g. 2026-05-29>"
status: not-started
related: []
---

# <Title>

## Context

<2–4 sentences: goal, affected files/modules, key constraints. Be terse.>

## Todos

- [ ] <Verb> `<symbol-or-file>` — <what changes, ≤ 12 words>
- [ ] <Verb> `<symbol-or-file>` — <what changes, ≤ 12 words>

## Notes

<Rationale, non-obvious constraints, architecture decisions, links to related plans.>
```

The `related:` field takes an array of `.plan.md` filenames (not full paths, not titles). Example:
```yaml
related: ["other-plan_abc12345.plan.md", "yet-another_def67890.plan.md"]
```

### Todo status key

Update checkboxes in place as work proceeds — do not restate status in chat:

| Marker | Meaning |
|---|---|
| `[ ]` | not-started |
| `[~]` | in-progress |
| `[x]` | done |
| `[!]` | blocked |

All todos begin as `[ ]` (not-started).

### Plan `status` lifecycle

Update the frontmatter `status` field as work progresses:

| Frontmatter value | When to set it |
|---|---|
| `not-started` | Plan created, no todo started yet |
| `in-progress` | First todo flipped to `[~]` or `[x]` |
| `complete` | All todos are `[x]` |
| `on-hold` | Work paused indefinitely; intent to resume later |
| `abandoned` | Plan will not be completed; document reason in `## Notes` |

---

## Step 4 — Confirm With the User

**Preferred workflow: Confirm BEFORE committing**

Present the plan summary and ask for confirmation before committing:

```
Plan: .plans/<filename>
Steps: <N>

1. <verb phrase, ≤ 8 words>
2. <verb phrase, ≤ 8 words>
...

Options:
  [start]  — approve and commit plan
  [adjust] — revise (describe changes)
```

Wait for the user's choice. Any affirmative response (`yes`, `proceed`, `go`, `ok`, `start`) without specifying `[adjust]` is treated as `[start]`.

- If `[adjust]`: ask what to revise, modify the plan in memory, and re-present the summary. Repeat until user confirms `[start]`.
- Once `[start]` is confirmed, commit the plan file.

**Fallback: Adjust after committing**

If the plan is already committed and the user wants to adjust, explain:

```
Plan committed to .plans/<filename>. To revise:
  Option A: Edit the file directly and commit with:
    git add .plans/<filename> && git commit -m "Revise plan: <summary>"
  Option B: Ask me to re-create the plan with different scope
```

---

## Step 4b — Handoff to Execution

After `[start]` confirmation and plan commit:

1. Display: "Plan created: .plans/<filename>"
2. Check the plan's `status` field:
   - **`not-started`** → "Next: Run `continue-plan` to begin" (or user can manually execute)
   - **`in-progress`** → "Next: Run `continue-plan` to resume from the first incomplete todo"
3. Note: `implement-plan` and `continue-plan` handle assist-memory lesson capture automatically when all todos reach `[x]`.

---

## Step 5 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- The todos in the file are the **source of truth** for status — update them in place.
- Put rationale in `## Notes`, not in todo text. Verbose todos cost tokens every time the file is read.
- A plan exceeding 15 steps signals scope creep — offer to split into two linked plans.
- Reference related plans by filename in the `related:` frontmatter field.
- Never nest sub-tasks inside a todo item. Either make it a new numbered step or a separate plan.
- If a later task invalidates a step, mark it `[x]` with a brief inline note, not a deletion.
