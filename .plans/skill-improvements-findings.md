# Skills Analysis — Improvements, Enhancements, and Expansions

> Generated: 2026-05-29
> Source plan: `analyze-skills-for-improvements-and-expansions_35cbc614.plan.md`
> Skills analyzed: create-plan, continue-plan, implement-plan, using-assist-memory

---

## Priority Key

| Symbol | Meaning |
|--------|---------|
| 🔴 | High — blocks correct behavior or causes user confusion |
| 🟡 | Medium — friction or inconsistency that accumulates over time |
| 🟢 | Low — polish, nice-to-have, edge case coverage |

---

## 1. Fixes to `create-plan`

| # | Priority | Finding | Proposed Fix |
|---|----------|---------|--------------|
| C1 | 🔴 | `sha256sum` unavailable on macOS | Replace with `date +%s \| shasum -a 256 \| cut -c1-8` |
| C2 | 🔴 | No `abandoned`/`on-hold` lifecycle state | Add both to frontmatter `status` lifecycle table with "when to set" guidance |
| C3 | 🟡 | No guidance on committing the plan file to git | Add Step 3 instruction: `git add .plans/<file>` and commit with message "Create plan: <title>" |
| C4 | 🟡 | No guidance on `.plans/` git-tracking vs. gitignore | Add a one-line note: commit `.plans/` for shared projects; gitignore for private scratch work |
| C5 | 🟡 | `related:` field format never shown non-empty | Add example: `related: ["other-plan_abc123.plan.md"]` |
| C6 | 🟡 | Slug algorithm underspecified (apostrophes, non-ASCII, consecutive punctuation) | Specify: strip non-alphanumeric except `-`, collapse multiple `-` to one, strip leading/trailing `-` |
| C7 | 🟡 | Split guidance loses already-gathered context | Add: "Capture gathered context in a `<slug>-context-notes.md` before stopping, reference it in both child plan Notes sections" |
| C8 | 🟡 | Step 4 confirm doesn't handle implicit "proceed"/"yes" | Add: "Any affirmative response without specifying `[adjust]` is treated as `[start]`" |
| C9 | 🟢 | No `due`/target-date field | Add optional `due:` field to plan frontmatter template |
| C10 | 🟢 | No per-todo effort estimate | Add optional `(S)`, `(M)`, `(L)` suffix convention for todos |
| C11 | 🟢 | No concrete filled example | Add an annotated example plan below the template |
| C12 | 🟢 | Hash collision risk with second-precision timestamp | Add a random suffix: `echo "$(date +%s)$$" \| shasum -a 256 \| cut -c1-8` |

---

## 2. Fixes to `continue-plan`

| # | Priority | Finding | Proposed Fix |
|---|----------|---------|--------------|
| R1 | 🔴 | `[!]` escalation path undefined ("report it and stop" says nothing concrete) | Define report format: show blocked todo + inline note, list suggested next actions (open GitHub issue, modify todo scope, ask user) |
| R2 | 🟡 | No structural validation on resume | Add pre-flight step matching `implement-plan`'s Step 3 — validate required todos by type before resuming |
| R3 | 🟡 | No commit message format specified | Add: "Use the todo text as the commit subject, matching `implement-plan` convention" |
| R4 | 🟡 | "All plans complete" case unhandled | Add: "If only complete plans exist, display them with a 'Nothing to resume' message and suggest `create-plan`" |
| R5 | 🟡 | Multi-in-progress list format unspecified | Specify: show filename, title, progress (X/N), and created date |
| R6 | 🟡 | Redundant status update in Step 4 for already-in-progress plans | Add guard: "Skip `status` update if frontmatter already shows `in-progress`" |
| R7 | 🟡 | No branch-suggestion step | Add to "Display Status" step: "Note current branch; if different from `<type>/<slug>` pattern, suggest switching" |
| R8 | 🟢 | No "what changed since last session" guidance | Add Step 2b: "Run `git log --oneline -5` to orient before resuming" |
| R9 | 🟢 | No stale-plan handling | Add guideline: "If plan has been in-progress > 14 days, re-read the context section and confirm assumptions are still valid before proceeding" |
| R10 | 🟢 | No inconsistent-state detection | Add to Step 1: "If status is `not-started` but some todos are `[x]`, flag the inconsistency and ask user to confirm correct status before proceeding" |

---

## 3. Fixes to `implement-plan`

| # | Priority | Finding | Proposed Fix |
|---|----------|---------|--------------|
| I1 | 🔴 | Branch creation is ambiguous ("suggested" but not enforced) | Make explicit: "Create the suggested branch before starting the first todo unless user says to use current branch" |
| I2 | 🟡 | No rollback guidance for regressing commits | Add to Guidelines: "If a committed todo breaks existing tests, revert the commit with `git revert HEAD`, mark todo `[!]`, note the regression, and stop" |
| I3 | 🟡 | Post-"no" behavior in pre-flight undefined | Add: "If user says no: ask whether to `[adjust]` the plan or `[abort]` (leave not-started)" |
| I4 | 🟡 | Mid-todo scope discovery not handled | Add to Step 4 rules: "If execution reveals a todo needs splitting, stop, mark it `[!]` with a note, and use `create-plan` to add the missing sub-todos before continuing" |
| I5 | 🟡 | Commit subject truncation unaddressed | Add: "Truncate todo text to 72 chars for git subject; add full text as commit body if truncated" |
| I6 | 🟡 | Pre-flight todo matching is fragile (keyword-based) | Replace keyword check with intent check: describe required todo *purpose* and let model match by meaning, not exact string |
| I7 | 🟡 | No environment pre-check | Add Step 2b: "Verify the project builds and tests pass before touching any code; stop with `[!]` if baseline is already broken" |
| I8 | 🟢 | No guidance for dirty working tree at start | Add to pre-flight: "If `git status` shows uncommitted changes, ask user to stash or commit before proceeding" |
| I9 | 🟢 | No handling when run on an in-progress plan | Add to Step 1: "If selected plan is `in-progress`, stop and redirect: 'Use continue-plan to resume this plan'" |
| I10 | 🟢 | Report completion missing from `continue-plan` | Normalize: extract shared "Report Completion" template and reference it from both skills |

---

## 4. Fixes to `using-assist-memory`

| # | Priority | Finding | Proposed Fix |
|---|----------|---------|--------------|
| M1 | 🔴 | Zero-results case unhandled | Add: "If no lessons returned, proceed as normal — note absence in your reasoning; do not halt or ask" |
| M2 | 🟡 | `memory_list_lessons` and `memory_get_lesson` not mentioned | Add a "Tool reference" section listing all available MCP tools with one-line descriptions |
| M3 | 🟡 | Conflicting lesson vs. current code unaddressed | Add: "If a lesson recommends approach X but the codebase already uses approach Y consistently, treat Y as the ground truth — update the lesson to reflect current reality" |
| M4 | 🟡 | Dedup search query craft unaddressed | Add: "Use 3–5 content words from the insight's core claim as the search query; avoid generic verbs like 'fix' or 'update'" |
| M5 | 🟡 | No lesson aging guidance | Add: "When updating an existing lesson, check its content for time-sensitive claims; if it references a version or API that's been replaced, update or remove" |
| M6 | 🟢 | No bootstrapping guidance | Add a "Starter lessons" appendix with 5 example high-quality initial lessons in the four common tag categories |
| M7 | 🟢 | No "too narrow" bad-lesson example | Add a counterexample: bad narrow: "when working in `src/auth/login.ts` on a Tuesday" |
| M8 | 🟢 | "Durable = still true next month" unexplained | Add: "Monthly threshold is a heuristic for filtering implementation-specific trivia (a function signature) from structural insights (how to approach a class of problem)" |
| M9 | 🟢 | Single-project use case ignored | Add note: "For single-project personal tools, codebase-specific facts that recur across sessions are valid lessons (e.g., non-obvious project conventions)" |

---

## 5. Cross-Skill Fixes

| # | Priority | Finding | Proposed Fix |
|---|----------|---------|--------------|
| X1 | 🔴 | Lesson capture is copy-paste in `implement-plan` and `continue-plan` | Extract to a shared `## Lesson Capture` block in `using-assist-memory`; replace duplicated sections with "Follow the using-assist-memory skill's capture procedure" |
| X2 | 🟡 | Memory query step number differs across skills | Normalize: query assist-memory as the first numbered step in all execution skills |
| X3 | 🟡 | Completion report format diverges | Define a canonical "Plan Complete Report" format in `using-assist-memory` or a shared `_shared-steps.md`; reference from all execution skills |
| X4 | 🟡 | Terminology inconsistent ("Pre-flight Check" vs. "Display Status") | Standardize to "Pre-flight" across all skills |
| X5 | 🟡 | Version metadata has no protocol | Add versioning section to all skills: increment minor on non-breaking additions, major on step removals or format changes; add `updated:` field to metadata table |
| X6 | 🟢 | `create-plan` silent on committing the plan file | Add to `create-plan` Step 3: commit the new plan file immediately with message "Create plan: <title>" |

---

## 6. New Skills to Build

| Skill | Priority | Purpose | Key behaviors |
|-------|----------|---------|---------------|
| `list-plans` | 🔴 | Day-to-day status overview | Table: title, type, status, progress (X/N), created date; sorted by status then date |
| `archive-plan` | 🔴 | Complete the plan lifecycle | Set status to `abandoned`; prompt for reason; capture partial insights to memory; record reason in Notes |
| `seed-memory` | 🟡 | Bootstrap empty assist-memory store | Detect empty store; walk 4–5 starter categories; scaffold 3–5 quality initial lessons with the user |
| `audit-memory` | 🟡 | Lifecycle management for lessons | List lessons sorted by `times_referenced`; flag zero-use and old lessons; identify near-duplicates; batch delete/update |
| `split-plan` | 🟢 | Executable split for oversized plans | Accept plan + split-point; produce two linked plan files; mark original abandoned; wire `related:` |
| `review-plan` | 🟢 | Deep pre-execution audit | Check context accuracy, todo order rationale, conflicts with active plans, estimated scope fit |

---

## Summary — Count by Priority

| Priority | Count |
|----------|-------|
| 🔴 High | 11 |
| 🟡 Medium | 27 |
| 🟢 Low | 16 |
| **Total** | **54** |

**Recommended sequencing for the implementation plan:**
1. Cross-skill fixes first (X1–X6) — they reduce duplication before individual skill edits
2. High-priority individual fixes (C1, C2, R1, I1, I2, M1)
3. New skills: `list-plans` and `archive-plan` (complete the lifecycle)
4. Medium-priority individual fixes
5. New skills: `seed-memory` and `audit-memory` (enhance the memory loop)
6. Low-priority polish and new skills: `split-plan`, `review-plan`
