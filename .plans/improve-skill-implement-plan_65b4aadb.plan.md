---
title: "Improve skill: implement-plan"
type: refactor
created: "2026-06-02"
status: not-started
related: []
---

# Improve skill: implement-plan

## Context

Audit finding: trigger completeness gap. The `description:` frontmatter covers "implement" and "execute this plan" but misses common natural-language invocations like "start working on", "begin", "run this plan", "let's do", "pick up this plan". Claude may not invoke the skill when users phrase requests naturally, bypassing its guardrails.

Affected file: `skills/implement-plan/SKILL.md`

## Todos

- [ ] Update `skills/implement-plan/SKILL.md` `description:` frontmatter — expand trigger phrases to include "start working on", "begin", "run this plan", "let's do", "pick up", "execute", and "start on"

## Notes

Current description ends with: "Use after create-plan to begin implementing a newly created not-started plan."

Replace the trigger clause with something like: "Use when the user says 'implement', 'execute', 'start working on', 'begin', 'run this plan', 'let's do this plan', 'pick up this plan', or otherwise wants to start turning a `.plan.md` file into code."
