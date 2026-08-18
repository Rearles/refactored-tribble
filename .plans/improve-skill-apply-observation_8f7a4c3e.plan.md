---
title: "Improve skill: apply-observation"
type: refactor
created: 2026-08-18
status: not-started
related: ["phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Improve Skill: Apply Observation

## Context

Apply three audit findings to apply-observation: add assist-memory lesson capture at end (Step 7), move skill existence validation from Step 3 to Step 2 for early failure, and clarify the decision boundary between apply-observation and triage-observations in Guidelines. All changes approved by user during Phase 1 audit.

## Todos

- [ ] Add Step 7 (Lesson Capture) after Step 6 in `skills/apply-observation/SKILL.md`
- [ ] Move skill existence validation logic from Step 3 to Step 2
- [ ] Update Step 3 description (remove validation reference)
- [ ] Clarify Guidelines: explain when to use apply-observation vs triage-observations
- [ ] Increment version in Metadata from 1.0 to 1.1 (additive changes)
- [ ] Commit changes to `skills/apply-observation/SKILL.md`

## Notes

**Approved findings from audit:**
1. Missing assist-memory lesson capture step (Step 1 queries but no capture at end)
2. Skill existence validation too late (currently Step 3, should be Step 2)
3. Unclear decision boundary in Guidelines (apply-observation vs triage-observations)

**Related:** Phase 1 audit plan; part of using-assist-skill integration effort

**Implementation order:** Changes are sequential edits to one file; execute in order; commit once at end.
