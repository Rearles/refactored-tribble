---
title: "Fix and harden skills/create-plan and skills/continue-plan"
type: "feature"
created: "2026-05-29"
status: in-progress
related: ["fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md", "build-new-skills_885245fe.plan.md", "skill-improvements-findings.md"]
---

# Fix and Harden `create-plan` and `continue-plan`

## Context

Addresses 10 medium/high-priority improvements to `skills/create-plan/SKILL.md` and `skills/continue-plan/SKILL.md` identified in `skill-improvements-findings.md` (findings C1–C8, R1–R7/R10). This plan is part 1 of a 2-part series; part 2 (`fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md`) covers implement-plan, using-assist-memory, and cross-skill fixes. Start this plan first — it has no dependencies.

## Todos

- [x] Fix `skills/create-plan/SKILL.md` — replace `sha256sum` with `shasum -a 256` (C1)
- [x] Add `abandoned`/`on-hold` to `skills/create-plan/SKILL.md` lifecycle table (C2)
- [x] Add git-commit guidance for plan file to `skills/create-plan/SKILL.md` (C3, C4)
- [x] Clarify `related:` format and slug algorithm in `skills/create-plan/SKILL.md` (C5, C6)
- [x] Add split-context-preservation and implicit-confirm guidance to `skills/create-plan/SKILL.md` (C7, C8)
- [x] Add `[!]` escalation definition and report format to `skills/continue-plan/SKILL.md` (R1)
- [x] Add pre-flight structural validation step to `skills/continue-plan/SKILL.md` (R2)
- [x] Add commit-message format and "all complete" case to `skills/continue-plan/SKILL.md` (R3, R4)
- [x] Add multi-in-progress display spec and branch-suggestion note to `skills/continue-plan/SKILL.md` (R5, R7)
- [x] Fix redundant status update guard and inconsistent-state detection in `skills/continue-plan/SKILL.md` (R6, R10)
- [ ] Test both SKILL.md files — verify all findings C1–C8 and R1–R7/R10 are addressed

## Notes

See `skill-improvements-findings.md` Section 1 (create-plan) and Section 2 (continue-plan) for the full finding details and proposed fixes. Reference finding IDs (C1, R1, etc.) are preserved in todo text for traceability.

**Test:** After all todos complete, re-read both modified SKILL.md files end-to-end and verify: (1) no `sha256sum` references remain, (2) lifecycle table shows `abandoned` and `on-hold`, (3) `[!]` escalation path has a defined report format, (4) all other findings from Sections 1–2 of the findings doc are addressed.
