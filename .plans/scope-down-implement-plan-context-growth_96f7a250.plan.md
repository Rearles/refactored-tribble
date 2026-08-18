---
title: "Scope down implement-plan skill to reduce context growth across long plan executions"
type: "refactor"
created: "2026-08-18"
status: not-started
related: ["improve-skill-implement-plan_65b4aadb.plan.md", "improve-skill-implement-plan_868b8c95.plan.md", "fix-implement-plan-memory-and-cross-skill_9efdf817.plan.md"]
---

# Scope Down implement-plan: Reduce Context Growth

## Context

`skills/implement-plan/SKILL.md` (158 lines, ~2.5k tokens) drives 33% of usage and correlates with 87% of usage occurring above 150k context, per the user's `/usage` report. The file itself is small — the cost is architectural: every todo executes inline in one continuous session, accumulating file reads, diffs, and test output across all todos with no checkpoint. Four low-risk trims, no quality tradeoff on the actual code-editing work.

## Todos

- [ ] Map tool calls implement-plan/SKILL.md actually invokes (Read/Edit/Write/Bash/Grep/Glob + `mcp__assist-memory__*`/`mcp__assist-skill__*` MCP tools) vs. full toolset
- [ ] Add `disallowed-tools` frontmatter field listing tools never referenced in the skill body
- [ ] Trim Step 4's status-display sub-step to 3 lines: progress counter, just-completed todo, next-up todo — drop the full checklist reprint
- [ ] Update Step 4's test-execution sub-step: targeted tests scoped to the todo's touched files per-todo; full suite only on the final todo or a todo whose purpose is explicit verification
- [ ] Add mid-plan checkpoint after every 3-4 completed todos: suggest `/compact` now, noting the plan file already externalizes progress so nothing is lost
- [ ] Bump Metadata version 1.3 → 1.4, Updated date (additive changes only)
- [ ] Re-read full SKILL.md, verify step numbering and cross-references still consistent

## Notes

- **`context: fork` is intentionally excluded from this plan.** A separate empirical test of whether forked-context skills can still pause for interactive user input (implement-plan relies on this for test-failure and ambiguous-todo prompts) is pending — it hit a session rate limit and will be retried. If it confirms forking preserves interactivity, that becomes a follow-up plan.
- **`model:`/`effort:` overrides also excluded** — blunt instruments that would apply to the whole skill invocation including real code edits; not worth the quality risk here. Better candidates: `list-plans`, `review-plan` (read-only, mechanical).
- Confirmed via claude-code-guide research (sourced from code.claude.com/docs/en/skills.md): `model`, `effort`, `allowed-tools`, `disallowed-tools`, `context: fork` are all real, documented SKILL.md frontmatter fields.
- `continue-plan` likely has the same status-reprint and test-scope issues (it resumes a plan mid-execution, similar Step 4 shape) — not in scope here; revisit separately if these trims prove out.
- Supersedes the "verify completion" remainder of `improve-skill-implement-plan_868b8c95` (closed directly, see that file).
