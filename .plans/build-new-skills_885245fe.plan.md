---
title: "Build six new skills to complete the planning and memory management suite"
type: "feature"
created: "2026-05-29"
status: not-started
related: ["fix-and-harden-existing-skills_7539be5b.plan.md"]
---

# Build New Skills

## Context

Findings from `skill-improvements-findings.md` identified six new skills needed to complete the suite. This plan creates all six. It depends on `fix-and-harden-existing-skills_7539be5b.plan.md` being complete first, so new skills conform to the normalized conventions (commit message format, pre-flight structure, memory query step position, versioning protocol). Affected surface: six new `skills/*/SKILL.md` files and their `skills/*/SETUP.md` files.

## Todos

- [ ] Create `skills/list-plans/SKILL.md` — dashboard table of all .plans/ with status and progress
- [ ] Create `skills/archive-plan/SKILL.md` — set abandoned status, capture partial insights, record reason
- [ ] Create `skills/seed-memory/SKILL.md` — bootstrap empty store with guided starter lesson creation
- [ ] Create `skills/audit-memory/SKILL.md` — review store for zero-use/stale/duplicate lessons
- [ ] Create `skills/split-plan/SKILL.md` — split oversized plan at a named point into two linked plans
- [ ] Create `skills/review-plan/SKILL.md` — deep pre-execution audit beyond implement-plan pre-flight
- [ ] Add `skills/list-plans/SETUP.md`, `skills/archive-plan/SETUP.md` — symlink instructions
- [ ] Add `skills/seed-memory/SETUP.md`, `skills/audit-memory/SETUP.md` — symlink instructions
- [ ] Add `skills/split-plan/SETUP.md`, `skills/review-plan/SETUP.md` — symlink instructions
- [ ] Test `list-plans` against current `.plans/` directory — verify output is correct and complete
- [ ] Test `archive-plan` on a scratch plan — verify abandoned status set and reason recorded

## Notes

**Sequencing:** Build `list-plans` and `archive-plan` first — they complete the plan lifecycle and are referenced by other skills. `seed-memory` and `audit-memory` next — they complete the memory lifecycle and can be dogfooded during this plan's execution. `split-plan` and `review-plan` last — they depend on stable conventions from the other skills.

**New skill template:** Each SKILL.md should follow the same structure as the existing skills:
- `name:` and `description:` frontmatter
- Metadata table with Version and Updated fields
- Numbered steps
- Guidelines section

**SETUP.md template:** Mirror `skills/using-assist-memory/SETUP.md` structure — symlink command, verification step, and a note on what Claude Desktop restart is needed.

**`list-plans` output format:**
```
Plans in .plans/ (4 total)

STATUS       PROGRESS  TITLE                                    CREATED
complete     9/9       Analyze skills for improvements          2026-05-29
not-started  0/22      Fix and harden existing skills           2026-05-29
not-started  0/11      Build new skills                         2026-05-29
```

**`archive-plan` behavior:**
1. Prompt: "Why is this plan being archived? (reason will be saved in Notes)"
2. Set frontmatter `status: abandoned`
3. Append to `## Notes`: "Archived <date>. Reason: <user input>"
4. Query assist-memory; if any in-progress todos had partial work, offer to capture lessons
5. Commit the updated plan file
