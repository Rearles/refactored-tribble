---
title: "Improve skill: skill-creator"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: skill-creator

## Context

Audit finding: step clarity gap in Step 6 (Offer to Activate). The step always offers the manual symlink command, but this repo auto-symlinks skills via `session-start.sh`. The guidance is misleading — users are either offered a redundant step or may believe the skill isn't active when it will be on the next session start.

Affected file: `skills/skill-creator/SKILL.md`

## Todos

- [ ] Update `skills/skill-creator/SKILL.md` Step 6 — check for `session-start.sh` auto-symlinking before offering the manual activation command

## Notes

Replace the current Step 6 activation offer with a repo-aware check:

```markdown
## Step 6 — Offer to Activate

Check whether skill symlinking is handled automatically:

- If `.claude/scripts/session-start.sh` exists and contains `~/.claude/skills`, inform the user:
  "This repo auto-symlinks skills via session-start.sh. `<name>` will be active on the next session start — no manual step needed. Restart your Claude Code session to pick it up now."
- Otherwise, offer the manual symlink as before:
  "Activate it now (symlink into ~/.claude/skills/)? [yes / no]"
  On yes, run the symlink command and verify with `ls -l`.
```
