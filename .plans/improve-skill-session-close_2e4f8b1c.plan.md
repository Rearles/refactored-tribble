---
title: "Improve skill: session-close"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Session Close

## Context

Add error handling for git commit operations in Step 1.

## Todos

- [ ] Add error handling to Step 1 when git add or commit fails
- [ ] Offer "proceed without committing" option on failure
- [ ] Increment version from 1.0 to 1.1
- [ ] Commit changes

## Notes

Finding: Step 1 doesn't handle git failures. Implementation: already applied.
