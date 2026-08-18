---
title: "Improve skill: new-branch"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: New Branch

## Context

Add two clarity improvements: (1) explain failure handling for `git pull --ff-only` when local default has diverged from origin; (2) clarify what "reuse" means when an existing branch is detected — checkout and sync, or choose a different name.

## Todos

- [ ] Add pull failure handling to Step 4 with recovery options (reset/rebase/abort)
- [ ] Expand Step 3 existing-branch path with explicit checkout+sync logic
- [ ] Increment version in Metadata from 1.1 to 1.2 (additive changes)
- [ ] Commit changes to `skills/new-branch/SKILL.md`

## Notes

**Approved findings from audit:**
1. Step 4 doesn't explain how to handle git pull failure
2. Step 3 doesn't clarify what "reuse" means for existing branches

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
