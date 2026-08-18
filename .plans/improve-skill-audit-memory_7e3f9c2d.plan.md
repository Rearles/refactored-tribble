---
title: "Improve skill: audit-memory"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Audit Memory

## Context

Add three improvements to audit-memory: (1) Step 8 for lesson capture from audit insights, (2) report skipped stale entries when user declines review, (3) expand duplicate-pair display to include content preview alongside dedup key. All changes enhance audit visibility and learning.

## Todos

- [ ] Add Step 8 (Lesson Capture) after Step 7 in `skills/audit-memory/SKILL.md`
- [ ] Update Step 3 (Phase B) to report deferred stale entries count when user says no
- [ ] Update Step 4 (Phase C) duplicate-pair format to include 60-char content preview
- [ ] Increment version in Metadata from 2.0 to 2.1 (additive changes)
- [ ] Commit changes to `skills/audit-memory/SKILL.md`

## Notes

**Approved findings from audit:**
1. Missing lesson capture step for audit insights
2. Skipped stale entries not reported when user declines review
3. Duplicate detection missing content preview (only shows dedup key)

**Related:** Phase 1 audit plan; part of assist-memory integration completeness

**Implementation:** Five sequential edits to one file; commit once at end.
