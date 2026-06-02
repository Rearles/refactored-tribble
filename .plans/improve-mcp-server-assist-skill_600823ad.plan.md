---
title: "Improve MCP server: assist-skill"
type: refactor
created: "2026-06-02"
status: not-started
related: ["improve-mcp-server-assist-memory_b1c6943d.plan.md"]
---

# Improve MCP server: assist-skill

## Context

Audit finding: smoke test coverage gap. `src/smoke-test.ts` never exercises the `has_more: true` / `next_offset` pagination path in `skill_list_observations`. The test inserts 3 observations and always lists with `limit: 10`, so the pagination logic in `index.ts` has zero coverage. Same gap as in assist-memory (see related plan).

Affected file: `mcp-servers/assist-skill/src/smoke-test.ts`

## Todos

- [ ] Update `mcp-servers/assist-skill/src/smoke-test.ts` — add pagination test block that inserts 5+ observations and verifies `has_more` and `next_offset` via the store's `list` + `count` methods

## Notes

Pagination block to add after the "List all observations" section:

```typescript
header("Pagination — has_more and next_offset");
store.add({ skill_name: "new-skill", kind: "other", summary: "D", detail: "d", trigger: "d" });
store.add({ skill_name: "new-skill", kind: "other", summary: "E", detail: "e", trigger: "e" });
const total5 = store.count();
assert(total5 === 5, "count is now 5");
const page1 = store.list({ limit: 2, offset: 0 });
assert(page1.length === 2, "page 1 returns 2 observations");
const hasMore = total5 > 0 + page1.length;
assert(hasMore === true, "has_more is true with 5 observations and limit=2");
const page2 = store.list({ limit: 2, offset: 2 });
assert(page2.length === 2, "page 2 returns 2 observations");
const page3 = store.list({ limit: 2, offset: 4 });
assert(page3.length === 1, "page 3 returns 1 remaining observation");
```
