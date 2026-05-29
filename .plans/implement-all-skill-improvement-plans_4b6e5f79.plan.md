---
title: "Sequentially implement all three skill improvement plans"
type: "feature"
created: "2026-05-29"
status: in-progress
related: ["fix-create-plan-and-continue-plan_ffe3910c.plan.md", "fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md", "build-new-skills_885245fe.plan.md"]
---

# Implement All Skill Improvement Plans

## Context

Three child plans exist in `.plans/` from the skills analysis work. They must be executed in order: plan 1 (fix create-plan + continue-plan) establishes the corrected conventions; plan 2 (fix implement-plan + using-assist-memory + cross-skill) normalizes those conventions across all skills; plan 3 (build new skills) creates new skills that must conform to the conventions established by plans 1 and 2. Each step delegates to `implement-plan` which manages its own progress tracking, commits, and lesson capture.

## Todos

- [x] Invoke `implement-plan` on `.plans/fix-create-plan-and-continue-plan_ffe3910c.plan.md`
- [x] Invoke `implement-plan` on `.plans/fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md`
- [~] Invoke `implement-plan` on `.plans/build-new-skills_885245fe.plan.md`

## Notes

Each child plan contains its own verification/test todos — the test requirement for this `feature`-type plan is satisfied within the child plans themselves.

Strict sequential execution is required: do not start todo 2 until todo 1's child plan is `complete`, and do not start todo 3 until todo 2's child plan is `complete`. The cross-skill normalization in plan 2 must be in place before the new skills in plan 3 are authored.
