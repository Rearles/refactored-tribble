---
title: "Improve skill: list-plans"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: List Plans

## Context

Add two discoverability/clarity improvements: (1) include explicit trigger phrases in description so Claude knows when to invoke the skill; (2) clarify Step 3 filter parsing with keyword examples and explain how to extract the filter from the user's message.

## Todos

- [ ] Add trigger phrases to description: "list plans", "show plans", "plan status", etc.
- [ ] Expand Step 3 with keyword synonyms (active/in-progress/pending, etc.)
- [ ] Add parsing guidance to Step 3 explaining keyword extraction from user message
- [ ] Increment version in Metadata from 1.0 to 1.1 (additive changes)
- [ ] Commit changes to `skills/list-plans/SKILL.md`

## Notes

**Approved findings from audit:**
1. Description lacks explicit trigger phrases for invocation
2. Step 3 doesn't explain how to parse filter argument from user message

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
