---
title: "Fix and harden all four existing skills with cross-skill and individual improvements"
type: "feature"
created: "2026-05-29"
status: abandoned
related: ["fix-create-plan-and-continue-plan_ffe3910c.plan.md", "fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md", "build-new-skills_885245fe.plan.md"]
---

# Fix and Harden Existing Skills

## Context

Findings from `skill-improvements-findings.md` identified 54 improvements across the four existing skills (create-plan, continue-plan, implement-plan, using-assist-memory) and six potential new skills. This plan covers all cross-skill fixes (X1–X6) and high/medium individual fixes (C1–C8, R1–R7, I1–I7, M1–M5). Cross-skill fixes run first to reduce duplication before editing individual skills. New skill creation is deferred to the linked sibling plan `build-new-skills_885245fe.plan.md`.

## Todos

- [ ] Fix `skills/create-plan/SKILL.md` — replace `sha256sum` with `shasum -a 256` (C1)
- [ ] Add `abandoned`/`on-hold` to `skills/create-plan/SKILL.md` lifecycle table (C2)
- [ ] Add git-commit guidance for plan file to `skills/create-plan/SKILL.md` (C3, C4)
- [ ] Clarify `related:` format and slug algorithm in `skills/create-plan/SKILL.md` (C5, C6)
- [ ] Add split-context-preservation and implicit-confirm guidance to `skills/create-plan/SKILL.md` (C7, C8)
- [ ] Add `[!]` escalation definition and report format to `skills/continue-plan/SKILL.md` (R1)
- [ ] Add pre-flight structural validation step to `skills/continue-plan/SKILL.md` (R2)
- [ ] Add commit-message format and "all complete" case to `skills/continue-plan/SKILL.md` (R3, R4)
- [ ] Add multi-in-progress display spec and branch-suggestion note to `skills/continue-plan/SKILL.md` (R5, R7)
- [ ] Fix redundant status update guard and inconsistent-state detection in `skills/continue-plan/SKILL.md` (R6, R10)
- [ ] Clarify branch-creation behavior in `skills/implement-plan/SKILL.md` pre-flight (I1)
- [ ] Add rollback guidance and post-"no" behavior to `skills/implement-plan/SKILL.md` (I2, I3)
- [ ] Add mid-todo scope-discovery procedure to `skills/implement-plan/SKILL.md` (I4)
- [ ] Add commit-subject truncation rule and environment pre-check to `skills/implement-plan/SKILL.md` (I5, I7)
- [ ] Fix pre-flight todo matching to be intent-based in `skills/implement-plan/SKILL.md` (I6)
- [ ] Add zero-results guidance and tool reference section to `skills/using-assist-memory/SKILL.md` (M1, M2)
- [ ] Add conflicting-lesson and dedup-query guidance to `skills/using-assist-memory/SKILL.md` (M3, M4)
- [ ] Add lesson aging/updating guidance to `skills/using-assist-memory/SKILL.md` (M5)
- [ ] Extract shared lesson-capture block and replace duplicates in implement/continue (X1)
- [ ] Normalize memory-query to Step 1 in all execution skills (X2)
- [ ] Define canonical completion-report format and apply to all execution skills (X3, X4)
- [ ] Add `updated:` field and versioning protocol to all four skill metadata tables (X5, X6)

## Notes

All findings sourced from `skill-improvements-findings.md`. Sequencing rationale: cross-skill fixes (todos 19–22) intentionally come last within the file but logically should be applied after individual skill edits are understood; however since they touch separate sections (metadata, shared content references) they can be applied in order without conflict.

The `related:` sibling plan (`build-new-skills_885245fe.plan.md`) should be started after this plan reaches `complete` — new skills should conform to the conventions normalized here.

**Test:** After all todos complete, re-read each skill file to verify the improvements are internally consistent and match the findings document. Verify macOS hash command works: `echo "$(date +%s)$$" | shasum -a 256 | cut -c1-8`.

Archived 2026-05-29. Reason: 22 todos exceeded create-plan's 15-step limit. Split into two compliant plans: `fix-create-plan-and-continue-plan_ffe3910c.plan.md` (10 todos) and `fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md` (12 todos). Use those plans instead.
