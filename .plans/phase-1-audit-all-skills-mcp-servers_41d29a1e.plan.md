---
title: "Phase 1: Audit all skills and MCP servers"
type: refactor
created: 2026-08-18
status: not-started
related: []
---

# Phase 1: Audit All Skills and MCP Servers

## Context

Conduct comprehensive quality audits of 24 skills and 3 MCP servers using skill-auditor and mcp-server-auditor procedures. Capture findings sequentially, get user approval for each, create improvement plans, and implement all approved changes. Add using-assist-skill integration to all 24 skills. Success: all tools pass quality checklists and are production-ready for Phase 2.

## Todos

- [ ] Run skill-auditor; audit apply-observation through using-assist-skill sequentially
- [ ] Review and approve/reject apply-observation findings; create improvement plan if approved
- [ ] Implement apply-observation improvements; commit changes
- [ ] Review and approve/reject archive-plan findings; create improvement plan if approved
- [ ] Implement archive-plan improvements; commit changes
- [ ] Review and approve/reject assist-mcp-fallback findings; create improvement plan if approved
- [ ] Implement assist-mcp-fallback improvements; commit changes
- [ ] Continue skill audits (audit-memory through using-assist-skill, 3 skills per batch)
- [ ] Review and approve/reject MCP server findings (assist-memory, assist-project, assist-skill)
- [ ] Implement all approved MCP server improvements; commit changes
- [ ] Wire using-assist-skill into all 24 skills (add capture step to each SKILL.md)
- [ ] Rebuild all MCP servers and run smoke tests
- [ ] Verify all skills pass skill-auditor; verify all servers pass mcp-server-auditor
- [ ] Create summary report; capture reusable lessons via using-assist-memory

## Notes

**Execution approach:**
- Audits run sequentially: one skill/server at a time
- User approves/rejects each finding before moving to next
- Improvement plans created per skill/server immediately after approval
- Commits happen after each skill/server implementation (not batched)
- using-assist-skill added to all 24 skills (no exceptions)

**Key constraints:**
- MCP servers: no console.log (breaks stdio), TypeScript strict mode, modern registerTool() API
- Skills: SKILL.md templates consistent, assist-memory integration at start, using-assist-skill capture at end
- All Zod schemas use .strict()
- Tool naming: snake_case with server-specific prefix (e.g. memory_, skill_)

**Expected outcomes:**
- 24 skills with integrated using-assist-skill
- 3 MCP servers passing 12-point quality checklist
- ~5-10 improvement plans created (depending on findings)
- Phase 2 (new servers: assist-decisions, assist-tasks) can proceed
