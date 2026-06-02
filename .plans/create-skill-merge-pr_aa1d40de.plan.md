---
title: "Create skill: merge-pr"
type: feature
created: "2026-06-02"
status: not-started
related: []
---

# Create skill: merge-pr

## Context

The `create-pr` skill handles opening a PR but there is no skill for closing one. Merging a PR involves checking four readiness conditions (CI, reviews, conflicts, draft status), choosing a merge method, executing the merge, and cleaning up the local working tree. Without a skill, users either do this manually or ask Claude ad hoc — losing the guardrails and the assist-memory capture loop. Affected file: `skills/merge-pr/SKILL.md` (new).

## Todos

- [ ] Create `skills/merge-pr/` with `SKILL.md` and `SETUP.md` using the standard skill templates
- [ ] Verify `SKILL.md` frontmatter: `name:` matches folder, `description:` includes trigger phrases, no `<placeholder>` tokens remain
- [ ] Commit `skills/merge-pr/`

## Notes

### Complete SKILL.md to create

```markdown
---
name: merge-pr
description: Check a pull request for merge readiness — CI status, required reviews, merge conflicts, draft state — then merge it with the user's preferred method and clean up the branch. Use when the user says "merge this PR", "merge the pull request", "ship this PR", "land this PR", "merge PR #N", or wants to complete the PR lifecycle after approval. Handles squash, merge-commit, and rebase strategies.
---

# Merge PR

Check a PR for readiness, merge it, and clean up.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-06-02 |

Versioning: increment the minor version for additive changes; increment the major version for breaking changes.

---

## Step 1 — Gather Context

\`\`\`
memory_relevant_lessons({
  task_description: "merging a pull request — CI checks, review requirements, merge conflicts"
})
\`\`\`

Apply returned lessons. Call `memory_record_used({ id })` for each that shapes decisions.

---

## Step 2 — Identify the PR

If the user provides a PR number or URL, use it directly.

Otherwise list open PRs and ask which to merge:
\`\`\`bash
gh pr list --state open --limit 20
\`\`\`

Fetch full PR state:
\`\`\`bash
gh pr view <number> --json number,title,state,isDraft,mergeable,statusCheckRollup,reviews,headRefName,baseRefName,url
\`\`\`

---

## Step 3 — Readiness Check

Evaluate four conditions silently before reporting:

| Check | Source field | Pass condition |
|---|---|---|
| **Not a draft** | `isDraft` | `false` |
| **CI passing** | `statusCheckRollup` | all checks `SUCCESS` or `NEUTRAL`; no `FAILURE` or `PENDING` |
| **Mergeable** | `mergeable` | `MERGEABLE` (not `CONFLICTING` or `UNKNOWN`) |
| **Reviews** | `reviews` | at least one `APPROVED`; no `CHANGES_REQUESTED` pending |

---

## Step 4 — Surface Blockers

If all checks pass, proceed directly to Step 5.

If any check fails, report:

\`\`\`
PR #<N>: <title>
<url>

Blockers:
  [!] Draft — mark ready for review before merging
  [!] CI failing — <comma-separated list of failed check names>
  [!] Merge conflict — rebase or resolve conflicts first
  [!] Awaiting review — no approvals, or changes requested

How to proceed? [fix-first / merge-anyway / cancel]
\`\`\`

- **fix-first** → stop here; let the user resolve and re-run the skill
- **merge-anyway** → proceed with merge despite blockers (user takes responsibility)
- **cancel** → stop and take no action

---

## Step 5 — Choose Merge Method

\`\`\`
Merge method for PR #<N>?
  [squash]  — one commit on <baseRef>, clean linear history  (recommended)
  [merge]   — explicit merge commit, preserves branch history
  [rebase]  — replay commits onto <baseRef>, no merge commit
\`\`\`

Guidance if the user is unsure:
- **squash** is the default for most feature branches — keeps the base branch readable
- **merge** when the branch history tells a meaningful story (e.g. a multi-day feature with coherent incremental commits)
- **rebase** when commits are already clean and atomic and you want a perfectly linear log

---

## Step 6 — Perform Merge

\`\`\`bash
gh pr merge <number> --<squash|merge|rebase> --delete-branch
\`\`\`

`--delete-branch` removes the remote branch immediately after merge. If the user explicitly wants to keep the remote branch, omit this flag.

---

## Step 7 — Post-Merge Cleanup

1. Determine the default branch (from Step 2's `baseRefName`, or `gh repo view --json defaultBranchRef --jq .defaultBranchRef.name`).
2. Check out the default branch and pull:
   \`\`\`bash
   git checkout <defaultBranch>
   git pull --ff-only origin <defaultBranch>
   \`\`\`
3. If a local branch matching `headRefName` exists, delete it:
   \`\`\`bash
   git branch -d <headRefName>
   \`\`\`
   Use `-D` only if `-d` fails and the user confirms the branch is fully merged.
4. Report:
   \`\`\`
   Merged:  PR #<N> — <title>
   Method:  <squash|merge|rebase>
   Remote branch deleted: <headRefName>
   Local:   <defaultBranch> at <short sha>
   \`\`\`

---

## Step 8 — Capture Lessons (using-assist-memory)

If the merge surfaced a reusable, non-obvious, durable insight about PR workflow, CI requirements, merge-conflict resolution, or branch conventions in this repo, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most merges produce nothing worth saving — silent restraint is correct.

---

## Step 9 — Capture Skill Observations (using-assist-skill)

Ask whether **this skill itself** surfaced something worth improving — a missing readiness check, a friction point, a missing merge-method guidance case. If it clears the `using-assist-skill` bar (actionable, durable, about the skill), record it: search first (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`.

---

## Guidelines

- Never merge a draft PR without explicit user confirmation via `merge-anyway`
- Always use `--delete-branch` by default; keeping remote branches is the exception
- Default to squash; only switch to merge or rebase if the user asks or the branch clearly warrants it
- If CI is failing and the user proceeds anyway, log it in the merge report — do not silently merge broken code
- This skill does not fix CI failures, resolve conflicts, or address review comments — it surfaces blockers and defers to the user
- If `gh` is not installed or not authenticated, report that and stop
```

### SETUP.md

Use the standard SETUP.md template with `<name>` = `merge-pr`. The session-start.sh auto-symlinks all `skills/*/` — no manual symlink needed. Note that this skill requires `gh` CLI authenticated to GitHub.
