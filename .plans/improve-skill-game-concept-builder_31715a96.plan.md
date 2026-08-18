---
title: "Improve skill: game-concept-builder"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Game Concept Builder

## Context

Add two safety/clarity improvements: (1) validate working directory in Step 1 before invoking assist-project wrapper — prevents silent fact partition corruption; (2) expand Step 4 consistency pass with concrete examples for each category so users know what to look for.

## Todos

- [ ] Add working-directory validation to Step 1 before assist-project calls
- [ ] Expand Step 4 with concrete examples for pillar alignment, loop integrity, scope reality, and contradictions
- [ ] Increment version in Metadata from 1.2 to 1.3 (additive changes)
- [ ] Commit changes to `skills/game-concept-builder/SKILL.md`

## Notes

**Approved findings from audit:**
1. Step 1 doesn't validate working directory — facts scatter if invoked from wrong partition
2. Step 4 doesn't give concrete examples of contradictions to flag

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
