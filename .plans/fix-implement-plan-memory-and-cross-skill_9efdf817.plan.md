---
title: "Fix skills/implement-plan and skills/using-assist-memory, apply cross-skill normalization"
type: "feature"
created: "2026-05-29"
status: in-progress
related: ["fix-create-plan-and-continue-plan_ffe3910c.plan.md", "build-new-skills_885245fe.plan.md", "skill-improvements-findings.md"]
---

# Fix `implement-plan` and `using-assist-memory`, Apply Cross-Skill Normalization

## Context

Addresses 12 medium/high-priority improvements to `skills/implement-plan/SKILL.md`, `skills/using-assist-memory/SKILL.md`, and cross-skill inconsistencies (findings I1–I7, M1–M5, X1–X6 from `skill-improvements-findings.md`). This is part 2 of a 2-part series. Part 1 (`fix-create-plan-and-continue-plan_ffe3910c.plan.md`) should be complete first so cross-skill conventions are applied consistently across all four skills.

## Todos

- [x] Clarify branch-creation behavior in `skills/implement-plan/SKILL.md` pre-flight (I1)
- [x] Add rollback guidance and post-"no" behavior to `skills/implement-plan/SKILL.md` (I2, I3)
- [x] Add mid-todo scope-discovery procedure to `skills/implement-plan/SKILL.md` (I4)
- [x] Add commit-subject truncation rule and environment pre-check to `skills/implement-plan/SKILL.md` (I5, I7)
- [x] Fix pre-flight todo matching to be intent-based in `skills/implement-plan/SKILL.md` (I6)
- [ ] Add zero-results guidance and tool reference section to `skills/using-assist-memory/SKILL.md` (M1, M2)
- [ ] Add conflicting-lesson and dedup-query guidance to `skills/using-assist-memory/SKILL.md` (M3, M4)
- [ ] Add lesson aging/updating guidance to `skills/using-assist-memory/SKILL.md` (M5)
- [ ] Extract shared lesson-capture block; replace duplicates in implement/continue with reference (X1)
- [ ] Normalize memory-query to Step 1 in all four execution skills (X2)
- [ ] Define canonical completion-report format; apply to all execution skills; standardize terminology to "Pre-flight" (X3, X4)
- [ ] Add `updated:` field and versioning protocol to all four skill metadata tables (X5, X6)
- [ ] Test all four SKILL.md files — verify all findings I1–I7, M1–M5, X1–X6 are addressed

## Notes

See `skill-improvements-findings.md` Sections 3–5 for full finding details. Cross-skill todos (9–12) touch all four SKILL.md files — batch-read all four before starting todo 9 to avoid re-reading each file separately.

**Test:** After all todos complete, verify: (1) no copy-paste lesson-capture blocks remain in implement-plan or continue-plan, (2) all four skills query assist-memory as Step 1, (3) all completion reports share a consistent format, (4) all four metadata tables have an `updated:` field.
