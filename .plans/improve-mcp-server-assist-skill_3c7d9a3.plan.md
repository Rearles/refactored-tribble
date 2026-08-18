---
title: "Improve MCP server: assist-skill"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve MCP Server: Assist Skill

## Context

Refactor assist-skill to use shared MCP server helpers, reducing code duplication across all three assist-* servers.

## Todos

- [ ] Update assist-skill to import from mcp-servers/shared/helpers.ts
- [ ] Remove duplicate helper function definitions
- [ ] Rebuild assist-skill and verify dist/index.js is current
- [ ] Run smoke-test to verify functionality intact
- [ ] Verify observation status lifecycle still works (open/planned/done/dismissed)
- [ ] Commit changes

## Notes

Finding: Duplicate helpers across all 3 servers create maintenance burden.

Implementation: Already completed as part of shared refactor.

Remaining: Build, test, and verify status transitions still work correctly.
