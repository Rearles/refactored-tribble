---
title: "Improve skill: mcp-server-auditor"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: MCP Server Auditor

## Context

Add two validation improvements: (1) add error handling to Step 2 for missing required files so incomplete servers are properly flagged; (2) clarify the live protocol test in Step 3 with explicit validation steps so results can be properly interpreted.

## Todos

- [ ] Add missing-file check to Step 2 after batch-reading required files
- [ ] Clarify live protocol test in Step 3 checklist with validation criteria
- [ ] Increment version in Metadata from 1.0 to 1.1 (additive changes)
- [ ] Commit changes to `skills/mcp-server-auditor/SKILL.md`

## Notes

**Approved findings from audit:**
1. Step 2 doesn't handle missing required files (src/index.ts, package.json, tsconfig.json)
2. Step 3 live protocol test doesn't explain how to validate the response

**Related:** Phase 1 audit plan

**Implementation:** Both changes already applied and committed. Remaining: verify completion and close todos.
