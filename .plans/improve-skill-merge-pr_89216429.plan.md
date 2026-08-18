---
title: "Improve skill: merge-pr"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Merge PR

## Context

Add two safety improvements: (1) verify gh CLI is available and authenticated at the start before attempting PR operations; (2) clarify the branch deletion logic explaining `-d` (safe) vs `-D` (force) so users understand the implications.

## Todos

- [ ] Add gh CLI verification to Step 1 before proceeding
- [ ] Expand Step 7 branch deletion guidance to explain `-d` vs `-D` safety
- [ ] Increment version in Metadata from 1.0 to 1.1 (additive changes)
- [ ] Commit changes to `skills/merge-pr/SKILL.md`

## Notes

**Approved findings from audit:**
1. Steps 2+ assume gh is available without checking upfront
2. Step 7 doesn't explain branch deletion safety (-d vs -D)

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
