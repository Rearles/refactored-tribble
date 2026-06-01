---
name: create-pr
description: Commit any uncommitted or untracked changes on the current branch, push it to GitHub with upstream set to origin, open a pull request to the repository's default branch, then summarize the changes and — after explicit approval — squash-merge the PR, delete the merged branch, and sync the local default branch. Use when the user asks to "create a PR", "open a pull request", "make a PR", "push and PR this branch", or wants the current branch committed, pushed, and up for review on GitHub.
---

# Create PR

Commit any pending work on the current branch, push it to GitHub with upstream set to `origin`, and open a pull request against the repository's default branch.

## Metadata

| Field | Value |
|---|---|
| Version | 4.3 |
| Updated | 2026-06-01 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour). **v2.0:** the skill now commits uncommitted/untracked changes as part of the flow (previously it refused and stopped) and always pushes with upstream set to `origin`. **v3.0:** added Step 5 — the skill now updates `README.md` at the repo root to reflect what is changing in the PR and includes that update in the commit before pushing. **v4.0:** the flow no longer ends at PR creation — after opening the PR it posts a summary of the changes (Step 8), asks for explicit merge approval (Step 9), squash-merges on approval (Step 10), and checks out + pulls the default branch the PR merged into (Step 11). **v4.1:** the squash-merge now deletes the merged feature branch on `origin` (`--delete-branch`), and Step 11 prunes the local feature branch after syncing the default branch. **v4.2:** added Step 13 — capture skill observations via `using-assist-skill`. **v4.3:** documented a **GitHub MCP execution path** so the skill works in sessions without the `gh` CLI (e.g. Claude Code on the web), and made remote-branch deletion **best-effort** (it can't always complete via MCP / a restricted git proxy).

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
| Squash-merge | `gh pr merge --squash --delete-branch` | `mcp__github__merge_pull_request` (`merge_method: "squash"`) — **no delete-branch option** |

The steps below show the `gh` form; substitute the MCP call when `gh` is unavailable. Local `git` operations (commit, push, branch prune) are the same either way — though a restricted git proxy may block branch-delete pushes (see Step 11).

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

After showing the summary, explicitly ask the user whether to merge:

```
Merge PR #<n> into <default> with a squash merge? [yes / no]
```

This is a **separate gate** from the Step 6 confirmation — committing/pushing and merging are distinct decisions. Wait for the user's response:
- Any affirmative (`yes`, `y`, `merge`, `go`) → proceed to Step 10.
- **`no`** (or anything non-affirmative) → stop here; leave the PR open for review and report that it's awaiting review. Do not merge.

Never squash-merge without this explicit approval, even if Step 6 was already approved.

---

## Step 10 — Squash & Merge

Once approved, squash-and-merge the PR using its number from Step 4/8, and delete the merged feature branch:

```bash
gh pr merge <number> --squash --delete-branch
# GitHub MCP backend (no gh): mcp__github__merge_pull_request({ owner, repo, pullNumber, merge_method: "squash" })
#   NOTE: the MCP merge has NO delete-branch option — remote deletion is handled best-effort in Step 11.
```

`gh pr merge --squash` collapses the branch's commits into a single commit on the default branch. `--delete-branch` removes the merged feature branch on `origin` (and the local copy, when run from inside the repo) once the merge succeeds — the branch's history now lives in the squash commit, so the standalone branch is redundant. Step 11 cleans up the local branch as a safety net in case it lingers.

- If the merge is **blocked** (failing required checks, unresolved reviews, merge conflicts, branch protection), do **not** force or override it — stop and report exactly what is blocking so the user can resolve it, then re-run.
- If checks are still running and the merge can't complete immediately, surface that to the user rather than waiting indefinitely (offer `gh pr merge <number> --squash --auto` only if the user wants auto-merge once checks pass).

---

## Step 11 — Sync the Default Branch & Clean Up the Merged Branch

After a successful merge, sync the local default branch, then remove the merged feature branch — remote first (best-effort), then local:

```bash
git checkout "$DEFAULT"
git pull origin "$DEFAULT"

# Remote branch: with `gh pr merge --delete-branch` (Step 10) it's already gone.
# On the GitHub MCP backend there is no delete-branch, so attempt it here — best-effort:
git push origin --delete "$BRANCH" || true
#   A restricted git proxy may reject this (e.g. HTTP 403), and branch protection can
#   block it too. If it can't complete, the merged remote branch simply remains — that
#   is NOT a failure: report it and point the user at the GitHub UI "Delete branch"
#   button or the repo's "automatically delete head branches" setting. Never force it.

# Prune the merged feature branch locally (safety net; works even after a squash merge)
git branch -d "$BRANCH" 2>/dev/null || true
```

The pull brings the squash-merged commit into your local default branch so subsequent work starts from the merged state. **Remote-branch deletion is best-effort:** automatic with `gh --delete-branch`, attempted via `git push --delete` on the MCP backend, and possibly blocked by a restricted proxy or branch protection — when it can't complete, say so and point the user at the GitHub UI rather than retrying or force-pushing. Use local `git branch -d` (never `-D`) so an unexpectedly-unmerged branch is surfaced, not force-deleted. Report the new HEAD commit (`git log --oneline -1`) to confirm the sync, and note whether the remote branch was deleted or still lingers.

---

## Step 12 — Capture Lessons

If this run surfaced a **reusable, non-obvious, durable** insight (a repo's PR/commit/merge conventions, a recurring `gh` or push gotcha), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, then prefer `memory_update_lesson` over `memory_add_lesson`. Most runs produce nothing worth saving; that restraint is expected.

---

## Step 13 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work* (Step 12), ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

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
- **Merging is a separate, explicit gate (Step 9).** Never squash-merge without distinct approval, even after the Step 6 confirmation. If the user declines, leave the PR open.
- Always use a **squash** merge (`gh pr merge --squash --delete-branch`, or `mcp__github__merge_pull_request` with `merge_method: "squash"` on the MCP backend). Never force or override a blocked merge — surface branch-protection/check failures and let the user resolve them.
- After a successful merge, sync the local default branch (`git checkout "$DEFAULT" && git pull origin "$DEFAULT"`) and clean up the merged feature branch. The local prune (`git branch -d "$BRANCH"`, never `-D`) is reliable; **remote deletion is best-effort** — automatic with `gh --delete-branch`, attempted via `git push origin --delete` on the MCP backend, and possibly blocked by a restricted proxy or branch protection. When it can't complete, report that the remote branch remains and point the user at the GitHub UI — never force it.
