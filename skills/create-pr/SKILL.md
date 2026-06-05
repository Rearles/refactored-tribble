---
name: create-pr
description: Commit any uncommitted or untracked changes on the current branch, push it to GitHub with upstream set to origin, open a pull request to the repository's default branch, then summarize the changes and — after explicit approval — check readiness, merge with the chosen method (squash/merge/rebase), delete the merged branch, and sync the local default branch. Use when the user asks to "create a PR", "open a pull request", "make a PR", "push and PR this branch", or wants the current branch committed, pushed, and up for review on GitHub.
---

# Create PR

Commit any pending work on the current branch, push it to GitHub with upstream set to `origin`, and open a pull request against the repository's default branch.

## Metadata

| Field | Value |
|---|---|
| Version | 4.6 |
| Updated | 2026-06-05 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour). **v2.0:** the skill now commits uncommitted/untracked changes as part of the flow (previously it refused and stopped) and always pushes with upstream set to `origin`. **v3.0:** added Step 5 — the skill now updates `README.md` at the repo root to reflect what is changing in the PR and includes that update in the commit before pushing. **v4.0:** the flow no longer ends at PR creation — after opening the PR it posts a summary of the changes (Step 8), asks for explicit merge approval (Step 9), squash-merges on approval (Step 10), and checks out + pulls the default branch the PR merged into (Step 11). **v4.1:** the squash-merge now deletes the merged feature branch on `origin` (`--delete-branch`), and Step 11 prunes the local feature branch after syncing the default branch. **v4.2:** added Step 13 — capture skill observations via `using-assist-skill`. **v4.3:** documented a **GitHub MCP execution path** so the skill works in sessions without the `gh` CLI (e.g. Claude Code on the web), and made remote-branch deletion **best-effort** (it can't always complete via MCP / a restricted git proxy). **v4.4:** Steps 10–11 replaced by delegation to the `merge-pr` skill. **v4.5:** reverted delegation — merge steps are self-contained again; incorporated `merge-pr`'s readiness check and blocker-surfacing into Steps 10–11; Step 9 now offers all three merge methods instead of hardcoding squash. **v4.6:** Step 10 now waits for all `in_progress`/`queued` checks to reach a terminal state before evaluating readiness; `PENDING` checks are no longer surfaced as merge blockers.

---

## Step 1 — Gather Context & Preflight

First, query assist-memory for relevant lessons:

```
memory_relevant_lessons({
  task_description: "commit pending changes, push the branch, and open a GitHub pull request"
})
```

Apply returned lessons (e.g. a repo's PR/commit conventions or a known `gh` gotcha). Call `memory_record_used({ id })` for each lesson that shapes your decisions.

Then verify the environment and capture the basics. Stop with a clear message if any check fails:

```bash
git rev-parse --is-inside-work-tree    # must be inside a git repo
gh auth status                         # gh CLI must be installed and authenticated
git remote -v                          # a remote must exist (assume 'origin' below; substitute if different)
BRANCH=$(git branch --show-current)    # empty ⇒ detached HEAD
```

Stop conditions for this step:
- **Not a git repo** → stop.
- **`gh` missing or not authenticated** → if a GitHub MCP server is available (e.g. the `mcp__github__*` tools, as on Claude Code on the web), switch to the **GitHub MCP backend** (see the table above) and continue. Otherwise stop; tell the user to install `gh` and run `gh auth login`.
- **No remote (or no GitHub remote)** → stop; there is nowhere to push.
- **Detached HEAD** (empty `$BRANCH`) → stop; ask the user to check out a branch.

### GitHub backend — `gh` or the GitHub MCP server

This skill is written with the **`gh` CLI** as the default backend. In sessions without `gh` but with a **GitHub MCP server** (e.g. Claude Code on the web, which exposes `mcp__github__*` tools), use the MCP equivalents — the flow is identical, only the calls differ:

| Operation | `gh` | GitHub MCP |
|---|---|---|
| Resolve default branch | `gh repo view --json defaultBranchRef` | `mcp__github__list_branches` (+ repo metadata) |
| Check existing PR | `gh pr list --head "$BRANCH"` | `mcp__github__list_pull_requests` (`head: "<owner>:<branch>"`, `state: "open"`) |
| Create PR | `gh pr create` | `mcp__github__create_pull_request` |
| Fetch PR state | `gh pr view <number> --json ...` | `mcp__github__pull_request_read` |
| Merge | `gh pr merge <number> --<method> --delete-branch` | `mcp__github__merge_pull_request` (`merge_method: "<squash\|merge\|rebase>"`) — **no delete-branch option** |

The steps below show the `gh` form; substitute the MCP call when `gh` is unavailable. Local `git` operations (commit, push, branch prune) are the same either way — though a restricted git proxy may block branch-delete pushes (see Step 13).

---

## Step 2 — Resolve the Default Branch

Determine the repository's default branch on GitHub and call it `$DEFAULT`:

```bash
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
# GitHub MCP backend: call mcp__github__list_branches and take the repo's default branch.
# Fallback (no gh / offline): git symbolic-ref --short refs/remotes/origin/HEAD  → strip the "origin/" prefix
#   (origin/HEAD is often unset on a fresh clone — prefer gh or the MCP call over this fallback)
```

**Guard:** if `$BRANCH` equals `$DEFAULT`, stop — you do not commit straight onto, or open a PR from, the default branch. Tell the user to create a feature branch first (`git checkout -b <name>`).

---

## Step 3 — Analyze Working-Tree & Sync State

Refresh remote-tracking refs, then take stock of both uncommitted work and what needs pushing:

```bash
git fetch origin --quiet

# Uncommitted/untracked changes — these WILL be committed (message drafted in Step 4)
git status --porcelain          # any output ⇒ there is work to commit
git diff                        # unstaged changes to review
git diff --cached               # already-staged changes to review

# Is the branch on GitHub at all?
git ls-remote --heads origin "$BRANCH"          # empty output ⇒ branch missing from GitHub

# Local commits not yet on the remote branch (only meaningful if it exists)
git rev-list --count origin/"$BRANCH"..HEAD 2>/dev/null

# Commits already on the branch vs the base
git rev-list --count "$DEFAULT".."$BRANCH"
```

**Analyze the working tree.** Read `git status --porcelain` and the diffs to understand what changed (modified, added, deleted, untracked) and plan to **commit all of it**. `git add -A` stages tracked changes *and* untracked files while still honoring `.gitignore`. Scan the list for anything that should not be committed — secrets, credentials, build artifacts, or large files not covered by `.gitignore`. If you spot such a file, surface it in Step 6 and exclude it (`git add <paths>`) rather than committing blindly.

Then classify what this run will do:
- **Pending changes present** → will create a commit, then push.
- **No pending changes, branch missing from GitHub** → will push the existing commits.
- **No pending changes, branch present with N unpushed commits** → will push.
- **No pending changes, branch present and fully in sync** → nothing to push.

**Stop condition:** if there are **no pending changes** *and* `git rev-list --count "$DEFAULT".."$BRANCH"` is `0` *and* no open PR already exists, there is nothing to open a PR for — report and stop.

---

## Step 4 — Check for an Existing PR, Then Draft the Commit & PR Content

First, check whether an open PR already exists for this branch:

```bash
gh pr list --head "$BRANCH" --state open --json number,url --jq '.[0]'
# GitHub MCP backend: mcp__github__list_pull_requests({ head: "<owner>:$BRANCH", state: "open" })
```

- **A PR already exists** → you will not create a new one; the commit + push will update it. Note its number and URL for the report.
- **No PR exists** → you will create one after pushing.

Draft the content you'll need:

1. **Commit message** — only if Step 3 found pending changes. Write a concise, imperative subject (≤ ~70 chars) plus a short body describing *what* changed and *why*, based on the working-tree diff. End it with the Claude Code co-author trailer (match the repo's existing commit style):
   ```
   Co-Authored-By: Claude <noreply@anthropic.com>
   ```
2. **PR title & body** — only if creating a new PR. Read the full set of changes that will land on the branch (already-committed *plus* the changes you're about to commit) and write them yourself:

   ```bash
   git log --oneline "$DEFAULT".."$BRANCH"     # already-committed history
   git diff "$DEFAULT"...HEAD                    # committed diff vs base
   git diff                                      # plus the pending changes about to be committed
   ```

   Write an imperative **title** (≤ ~70 chars) and a **body** with:
   - **Summary** — what changed and why (1–3 sentences or bullets).
   - **Changes** — notable edits, grouped if there are several.
   - **Test plan** — how it was or should be verified (omit only if genuinely N/A).

   End the body with:
   ```
   🤖 Generated with [Claude Code](https://claude.com/claude-code)
   ```

---

## Step 5 — Update Root README.md

Based on the pending changes analyzed in Step 3 and your understanding of the full diff, update `README.md` at the repository root to accurately reflect what is changing in this PR.

**How to do it:**

1. Read the current `README.md`.
2. Cross-reference with the full diff:
   ```bash
   git diff "$DEFAULT"...HEAD     # already-committed changes on this branch
   git diff                       # pending uncommitted changes
   ```
3. Determine what the README needs to reflect:
   - New tools, skills, MCP servers, or utilities added → add entries to the relevant sections.
   - Items removed or renamed → update or remove those entries.
   - Directory structure changes → update the repo layout tree.
   - Items that were "What's coming" and are now shipped → move them to "What's here today".
   - Behavior or capability changes to existing items → update their descriptions.
4. Write the updated `README.md`. Keep the same structure and voice as the existing file; do not expand sections beyond what the code actually supports.
5. If `README.md` already accurately describes the changes (i.e. it was pre-updated or the changes are internal and don't affect the public surface), skip the write — a no-op is correct.

The README update is staged alongside the other changes in Step 7 (`git add -A` picks it up automatically). Note the outcome in the Step 6 confirmation summary:

```
README: <"updated — <brief description of what changed>" | "no update needed — already accurate">
```

---

## Step 6 — Confirm the Plan

Present a single confirmation summarizing everything before any outward-facing action:

```
Branch:   <branch>  →  <default>
Commit:   <"N file(s): <list>" | "nothing to commit">
          message: <commit subject>
Push:     <"create branch on origin (set upstream)" | "N commit(s)" | "nothing — already in sync">
PR:       <"create new" | "update existing #<n> (<url>)">
Title:    <proposed PR title>
README:   <"updated — <what changed>" | "no update needed">
Body:
  <proposed body preview>

Proceed? [yes / edit / no]
```

Wait for the user's response:
- **`edit`** → revise the commit message, the files to include, the PR title/body, or scope, and re-show the summary.
- Any affirmative (`yes`, `y`, `go`, `proceed`) → execute Step 7.
- **`no`** → stop without making any changes.

---

## Step 7 — Execute

Run only the actions the plan called for, in order:

```bash
# 1) Commit pending work — only if Step 3 found changes (README update is included via git add -A)
git add -A                       # stages tracked + untracked, honoring .gitignore
#   (or `git add <paths>` to exclude anything flagged in Step 6)
git commit -F "$COMMIT_MSG_FILE" # use the approved message (write it to a temp file first)

# 2) Push the branch, setting upstream to origin
git push -u origin "$BRANCH"     # creates the remote branch if missing; sets/updates upstream

# 3) Create the PR — skip if updating an existing one
BODY_FILE=$(mktemp)
# …write the approved body into "$BODY_FILE"…
gh pr create --base "$DEFAULT" --head "$BRANCH" --title "<approved title>" --body-file "$BODY_FILE"
rm -f "$BODY_FILE"
# GitHub MCP backend (no gh): mcp__github__create_pull_request({ owner, repo, base: "$DEFAULT", head: "$BRANCH", title, body })
```

`gh pr create` prints the new PR URL on success. Report the final PR URL to the user as a clickable link — the newly created PR, or the existing one that the push just updated.

If `git push` is **rejected** (the remote has commits you don't), stop and report — do not force-push. Ask the user to reconcile (`git pull --rebase`) and re-run.

---

## Step 8 — Summarize the PR

Immediately after the PR is created (or updated), post a concise **summary of what changed in the PR** to the user in chat. This is a human-readable recap to orient the user before they decide whether to merge — not a re-paste of the PR body.

Build it from the same diff you analyzed in Step 4:

```bash
git log --oneline "$DEFAULT".."$BRANCH"   # commits landing in the PR
git diff --stat "$DEFAULT"...HEAD          # files changed, insertions/deletions
```

Present:

```
PR #<n> created: <url>

Summary of changes:
- <grouped bullet of what changed, file/area oriented>
- <…>

Files: <N changed, +X / −Y>
```

Keep it tight — a few bullets that capture the substance, not a file-by-file dump.

---

## Step 9 — Request Merge Approval

After showing the summary, ask whether to merge and which method to use:

```
Merge PR #<n> into <default>?
  [squash]  — one commit on <default>, clean linear history  (recommended)
  [merge]   — explicit merge commit, preserves branch history
  [rebase]  — replay commits onto <default>, no merge commit
  [no]      — leave PR open for review
```

This is a **separate gate** from the Step 6 confirmation — committing/pushing and merging are distinct decisions. Wait for the user's response:
- **`squash`**, **`merge`**, or **`rebase`** → record as `$METHOD` and proceed to Step 10.
- **`no`** (or anything non-affirmative) → stop here; leave the PR open and report it's awaiting review.

Never merge without this explicit approval, even if Step 6 was already approved.

---

## Step 10 — Readiness Check

Fetch the current PR state and its check runs:

```bash
gh pr view <number> --json number,title,state,isDraft,mergeable,statusCheckRollup,reviews,headRefName,baseRefName,url
# GitHub MCP backend:
#   mcp__github__pull_request_read({ owner, repo, pullNumber: <number>, method: "get" })
#   mcp__github__pull_request_read({ owner, repo, pullNumber: <number>, method: "get_check_runs" })
```

**Wait for all checks to reach a terminal state before evaluating.** If any check has status `in_progress` or `queued`, poll every 30 seconds until all checks are terminal (`success`, `failure`, `cancelled`, `skipped`, `neutral`). Announce each poll round to the user: `"Waiting for: <check name> (~Xs elapsed)..."`. Time out after 10 minutes and treat still-running checks as a blocker.

Then evaluate four conditions:

| Check | Source field | Pass condition |
|---|---|---|
| **Not a draft** | `isDraft` | `false` |
| **CI passing** | `statusCheckRollup` / `get_check_runs` | all checks terminal with `SUCCESS` or `NEUTRAL`; no `FAILURE` or `CANCELLED` |
| **Mergeable** | `mergeable` | `MERGEABLE` (not `CONFLICTING` or `UNKNOWN`) |
| **Reviews** | `reviews` | at least one `APPROVED`; no `CHANGES_REQUESTED` pending |

If all checks pass, skip Step 11 and proceed directly to Step 12.

---

## Step 11 — Surface Blockers

If any check failed, report:

```
PR #<n>: <title>
<url>

Blockers:
  [!] Draft — mark ready for review before merging
  [!] CI failing — <comma-separated list of failed check names>
  [!] Merge conflict — rebase or resolve conflicts first
  [!] Awaiting review — no approvals, or changes requested

How to proceed? [fix-first / merge-anyway / cancel]
```

- **fix-first** → stop here; let the user resolve and re-run from Step 9.
- **merge-anyway** → proceed despite blockers; log the active blockers in the final merge report — do not silently merge broken code.
- **cancel** → stop; leave the PR open. The PR was already created successfully in Step 7 — canceling here only skips the merge.

---

## Step 12 — Perform Merge

Merge using `$METHOD` and delete the remote branch:

```bash
gh pr merge <number> --<squash|merge|rebase> --delete-branch
# GitHub MCP backend (no gh): mcp__github__merge_pull_request({ owner, repo, pullNumber: <number>, merge_method: "<squash|merge|rebase>" })
#   NOTE: the MCP merge has NO delete-branch option — remote deletion is handled best-effort in Step 13.
```

If the merge is **blocked** by branch protection, a required check, or an unresolved conflict, do **not** force or override it — stop and report exactly what is blocking so the user can resolve it, then re-run.

---

## Step 13 — Sync the Default Branch & Clean Up

After a successful merge, sync the local default branch and remove the merged feature branch:

```bash
git checkout "$DEFAULT"
git pull --ff-only origin "$DEFAULT"

# Remote branch: with `gh pr merge --delete-branch` (Step 12) it's already gone.
# On the GitHub MCP backend there is no delete-branch, so attempt it here — best-effort:
git push origin --delete "$BRANCH" || true
#   A restricted git proxy may reject this (e.g. HTTP 403), and branch protection can
#   block it too. If it can't complete, the merged remote branch simply remains — that
#   is NOT a failure: report it and point the user at the GitHub UI "Delete branch"
#   button or the repo's "automatically delete head branches" setting. Never force it.

# Prune the merged feature branch locally
git branch -d "$BRANCH" 2>/dev/null || true
```

Use `git branch -d` (never `-D`) so an unexpectedly-unmerged branch is surfaced, not force-deleted.

Report:
```
Merged:  PR #<n> — <title>
Method:  <squash|merge|rebase>
Remote branch deleted: <branch>
Local:   <default> at <short sha>
```

---

## Step 14 — Capture Lessons

If this run surfaced a **reusable, non-obvious, durable** insight (a repo's PR/commit/merge conventions, CI requirements, a recurring `gh` or push gotcha), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, then prefer `memory_update_lesson` over `memory_add_lesson`. Most runs produce nothing worth saving; that restraint is expected.

---

## Step 15 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work* (Step 14), ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Guidelines

- Commit pending work as part of the flow, but **never sweep in files that should be ignored** — review the staged list and respect `.gitignore`; exclude secrets, credentials, and build artifacts.
- Always update `README.md` at the repo root to reflect the PR's changes (Step 5) before committing — the update is included in the same commit as the feature work.
- Always push with `git push -u origin "$BRANCH"` so the branch's upstream is set to `origin`; skip the push only when there is genuinely nothing new (no pending changes and already in sync).
- Never force-push. If a push is rejected, surface it and let the user reconcile — do not `--force`.
- Never commit onto, or open a PR from, the default branch; always guard on `$BRANCH != $DEFAULT`.
- If an open PR already exists for the branch, the commit + push updates it; do not create a duplicate.
- Assume the remote is `origin`; if `git remote` shows a different name, substitute it throughout.
- The PR base is always the repository's default branch resolved from GitHub — never assumed to be `main`.
- **GitHub backend:** prefer the `gh` CLI; when it's absent but a GitHub MCP server is present (`mcp__github__*`, e.g. Claude Code on the web), use the MCP equivalents per the table after Step 1. The flow is identical — only the GitHub calls differ.
- All write actions through PR creation (commit, push, PR) happen in Step 7 after the Step 6 confirmation; Steps 1–5 are read-only analysis.
- After creating the PR, always post a plain-language summary of the changes (Step 8) before asking about merge.
- **Merging is a separate, explicit gate (Step 9).** Never merge without distinct approval, even after the Step 6 confirmation. If the user declines, leave the PR open.
- Default to recommending **squash**; accept merge or rebase if the user chooses them.
- If CI is failing and the user proceeds with `merge-anyway`, log the active blockers in the merge report — do not silently merge broken code.
- After a successful merge, sync the local default branch and clean up the merged feature branch. Use `git branch -d` (never `-D`). **Remote deletion is best-effort** — automatic with `gh --delete-branch`, attempted via `git push origin --delete` on the MCP backend, and possibly blocked by a restricted proxy or branch protection. When it can't complete, report it and point the user at the GitHub UI — never force it.
