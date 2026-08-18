---
title: "Improve MCP server: assist-memory"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve MCP Server: Assist Memory

## Context

Refactor assist-memory to use shared MCP server helpers, reducing code duplication across all three assist-* servers (assist-memory, assist-project, assist-skill).

## Todos

- [ ] Extract shared helpers to mcp-servers/shared/helpers.ts
- [ ] Update assist-memory to import textResult, jsonResult, formatMarkdown from shared
- [ ] Remove duplicate helper function definitions
- [ ] Rebuild assist-memory and verify dist/index.js is current
- [ ] Run smoke-test to verify functionality intact
- [ ] Commit changes

## Notes

Finding: All 3 servers duplicate textResult, jsonResult, and format functions (~100 LOC total).

Implementation: Already completed. Shared helpers created, all 3 servers refactored.

Remaining: Rebuild and smoke-test to ensure no regressions.
