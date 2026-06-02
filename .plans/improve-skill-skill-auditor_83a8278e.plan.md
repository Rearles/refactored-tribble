---
title: "Improve skill: skill-auditor"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: skill-auditor

## Context

Audit finding: missing cases gap. The skill always audits every skill in alphabetical order with no way to target a subset. As the suite grows, full audits become expensive; there's no way to re-audit a single skill after implementing changes without running everything.

Affected file: `skills/skill-auditor/SKILL.md`

## Todos

- [ ] Update `skills/skill-auditor/SKILL.md` Step 2 — add optional filter prompt after listing all skills to allow auditing a subset

## Notes

In Step 2, after presenting the full ordered list, add:

```markdown
Then ask:
"Audit all N skills, or specific ones? [all / list names]"

- If the user responds `all`, proceed with the full list.
- If the user names specific skills, restrict the audit order to those skills only — still placing `skill-auditor` last if it is included.
```

This allows targeted re-audits after plan implementation without running the full suite.
