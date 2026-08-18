---
title: "Improve skill: create-pr"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Create PR

## Context

Clarify remote branch deletion outcome in Step 13 report format. When the MCP backend or a restricted proxy blocks remote deletion, users need to know it failed so they can complete it manually via GitHub UI. Updated report template to show success/failure status.

## Todos

- [ ] Update Step 13 report format to show `Remote branch deleted: <yes / no — blocked by <reason>>`
- [ ] Add guidance text: "When deletion is blocked, point user at GitHub UI or manual git command"
- [ ] Increment version in Metadata from 4.5 to 4.6 (additive changes)
- [ ] Commit changes to `skills/create-pr/SKILL.md`

## Notes

**Approved finding from audit:**
- Step 13 report format doesn't account for remote deletion failure (MCP backend, branch protection, restricted proxy)

**Note:** Finding 1 (squash recommendation highlight) was already implemented — Step 9 correctly shows "(recommended)" after squash option.

**Related:** Phase 1 audit plan

**Implementation:** Changes already applied and committed. Remaining: verify completion and close todos.
