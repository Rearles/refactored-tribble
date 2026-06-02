---
title: "Improve skill: archive-plan"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: archive-plan

## Context

Audit finding: the `related:` frontmatter field is referenced only in Guidelines with no active step that reads it and surfaces sibling plans. Step 7 (Report) should explicitly surface any related plans so the user can decide whether to cascade the archive.

Affected file: `skills/archive-plan/SKILL.md`

## Todos

- [ ] Update `skills/archive-plan/SKILL.md` Step 7 — add sub-step to read `related:` field and list sibling plans in the report

## Notes

Current Step 7 output is:
```
Archived: .plans/<filename>
Reason: <reason>
Lessons captured: <N or "none">
```

Add after "Lessons captured":
```
2. Read the `related:` frontmatter field of the archived plan. If any filenames are listed, include them in the report:
   Related plans: <filename>, <filename>
   Check whether these should also be archived.
```

This prevents silent omission of cascading archive candidates when a plan has `related:` siblings.
