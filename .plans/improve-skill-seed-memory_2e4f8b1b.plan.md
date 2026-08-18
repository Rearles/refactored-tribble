---
title: "Improve skill: seed-memory"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Seed Memory

## Context

Add quality bar validation in Step 3 before capturing lessons.

## Todos

- [ ] Add quality gate check (Reusable/Non-obvious/Durable) before memory_add_lesson in Step 3
- [ ] Increment version from 1.1 to 1.2
- [ ] Commit changes

## Notes

Finding: Step 3 doesn't validate lessons against the quality bar before adding. Implementation: already applied.
