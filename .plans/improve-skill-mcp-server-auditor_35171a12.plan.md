---
title: "Improve skill: mcp-server-auditor"
type: refactor
created: "2026-06-02"
status: not-started
related: ["improve-skill-skill-auditor_83a8278e.plan.md"]
---

# Improve skill: mcp-server-auditor

## Context

Audit findings across two checklist dimensions:
1. **Missing cases** — no subset/filter support; the skill always audits all servers even when the user wants to re-check just one after implementing a fix.
2. **Step clarity** — Step 3 says "re-read its source files (for freshness)" without specifying which files, while Step 2 has an explicit file list. Ambiguous scope could cause `package.json` and `tsconfig.json` to be skipped on re-read.

Affected file: `skills/mcp-server-auditor/SKILL.md`

## Todos

- [ ] Update `skills/mcp-server-auditor/SKILL.md` Step 2 — add optional filter prompt after listing all servers
- [ ] Update `skills/mcp-server-auditor/SKILL.md` Step 3 — replace "re-read its source files (for freshness)" with "re-read the same files listed in Step 2 (for freshness)"

## Notes

### Step 2 filter prompt to add (after the ordered list, before the "Do not begin" line):

```markdown
Then ask:
"Audit all N servers, or specific ones? [all / list names]"

- If the user responds `all`, proceed with the full list.
- If the user names specific servers, restrict the audit order to those servers only.
```

### Step 3 re-read wording fix:

Change: "re-read its source files (for freshness)"
To: "re-read the same files listed in Step 2 (for freshness)"
