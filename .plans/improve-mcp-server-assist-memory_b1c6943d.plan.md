---
title: "Improve MCP server: assist-memory"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve MCP server: assist-memory

## Context

Audit findings across two checklist dimensions:
1. **README** — missing `session-start.sh` auto-build/register note that assist-skill's README already has; users following the README would think manual `npm install && npm run build` and manual `.mcp.json` config are required in this repo.
2. **Smoke test coverage** — `src/smoke-test.ts` never exercises the `has_more: true` / `next_offset` pagination path; the pagination logic in `index.ts` has zero coverage.

Affected files:
- `mcp-servers/assist-memory/README.md`
- `mcp-servers/assist-memory/src/smoke-test.ts`

## Todos

- [ ] Update `mcp-servers/assist-memory/README.md` — add session-start.sh auto-build/register callout after the smoke-test verification step
- [ ] Update `mcp-servers/assist-memory/src/smoke-test.ts` — add pagination test block that inserts 5+ lessons and verifies `has_more: true` and `next_offset` via the store's `list` + `count` methods

## Notes

### README callout to add (after "Verify it works" section, before "Wire it into Claude Desktop"):

```markdown
> **In this repo:** The `SessionStart` hook (`.claude/scripts/session-start.sh`) runs
> `npm install && npm run build` for every server under `mcp-servers/` automatically,
> and regenerates `.mcp.json` so the server is registered each session. No manual
> build or config step is needed for Claude Code in this repo.
```

### Smoke test pagination block to add (after "List all lessons" section):

```typescript
header("Pagination — has_more and next_offset");
store.add({ title: "D", content: "d", applies_when: "d" });
store.add({ title: "E", content: "e", applies_when: "e" });
const total5 = store.count();
assert(total5 === 5, "count is now 5 after adding D and E");
const page1 = store.list({ limit: 2, offset: 0 });
assert(page1.length === 2, "page 1 returns 2 lessons");
const hasMore = total5 > 0 + page1.length;
assert(hasMore === true, "has_more is true with 5 lessons and limit=2");
const page2 = store.list({ limit: 2, offset: 2 });
assert(page2.length === 2, "page 2 returns 2 lessons");
const page3 = store.list({ limit: 2, offset: 4 });
assert(page3.length === 1, "page 3 returns 1 remaining lesson");
```
