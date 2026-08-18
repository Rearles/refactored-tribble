---
title: "Improve skill: implement-plan"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Implement Plan

## Context

Add two safety/clarity improvements: (1) guard Step 1 against accidentally running implement-plan on an in-progress plan — redirect to continue-plan; (2) add test-before-commit gate in Step 4 so failures are caught and explained to the user before state is committed.

## Todos

- [ ] Add status check to Step 1 to redirect in-progress plans to continue-plan
- [ ] Add test-execution gate to Step 4 before committing each todo
- [ ] Clarify Step 4 to ask user how to fix failing tests before continuing
- [ ] Increment version in Metadata from 1.2 to 1.3 (additive changes)
- [ ] Commit changes to `skills/implement-plan/SKILL.md`

## Notes

**Approved findings from audit:**
1. Step 1 doesn't guard against accidentally running implement-plan on an in-progress plan
2. Step 4 commits without testing first — should run tests before commit and ask user how to fix failures

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
