---
title: "Improve skill: audit-memory"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: audit-memory

## Context

Audit finding: missing MCP fallback guidance. Step 2 calls `memory_list_lessons` but has no fallback block for when the assist-memory MCP server is unavailable. Every other skill that uses MCP tools includes a `node scripts/mcp-call.mjs` fallback; audit-memory is the only one that doesn't.

Affected file: `skills/audit-memory/SKILL.md`

## Todos

- [ ] Update `skills/audit-memory/SKILL.md` Step 2 — add fallback block after `memory_list_lessons` call

## Notes

Fallback block to add after the `memory_list_lessons` call in Step 2:

```
If the MCP tools aren't available in this session, route through the fallback:
\`\`\`bash
node scripts/mcp-call.mjs assist-memory memory_list_lessons '{}'
\`\`\`
```
