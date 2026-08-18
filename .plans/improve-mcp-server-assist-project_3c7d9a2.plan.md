---
title: "Improve MCP server: assist-project"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve MCP Server: Assist Project

## Context

Refactor assist-project to use shared MCP server helpers, reducing code duplication across all three assist-* servers.

## Todos

- [ ] Update assist-project to import from mcp-servers/shared/helpers.ts
- [ ] Remove duplicate helper function definitions
- [ ] Rebuild assist-project and verify dist/index.js is current
- [ ] Run smoke-test to verify functionality intact
- [ ] Verify project-scoped fact retrieval still works correctly
- [ ] Commit changes

## Notes

Finding: Duplicate helpers (textResult, jsonResult, formatFactMarkdown) shared across 3 servers.

Implementation: Already completed as part of shared refactor.

Remaining: Build and test to ensure project-scoping not affected.
