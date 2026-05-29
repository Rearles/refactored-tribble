---
name: create-pr
description: Push the current branch to GitHub when it's missing from the remote or has unpushed commits, then open a pull request from it to the repository's default branch. Use when the user asks to "create a PR", "open a pull request", "make a PR", "push and PR this branch", or wants the current branch up on GitHub and reviewed.
---

# Create PR

Get the current branch onto GitHub and open a pull request against the default branch — pushing only when the branch is missing from the remote or has commits that aren't there yet.

## Metadata

| Field | Value |
|---|---|
| Version | 1.0 |
| Updated | 2026-05-29 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context & Preflight

First, query assist-memory for relevant lessons:

```
memory_relevant_lessons({
  task_description: "push the current branch and open a GitHub pull request"
})
```

Apply returned lessons (e.g. a repo's PR conventions or a known `gh` gotcha). Call `memory_record_used({ id })` for each lesson that shapes your decisions.

Then verify the environment and capture the basics. Stop with a clear message if any check fails:

```bash
git rev-parse --is-inside-work-tree    # must be inside a git repo
gh auth status                         # gh CLI must be installed and authenticated
git remote -v                          # a remote must exist (assume 'origin' below; substitute if different)
BRANCH=$(git branch --show-current)    # empty ⇒ detached HEAD
```

Stop conditions for this step:
- **Not a git repo** → stop.
- **`gh` missing or not authenticated** → stop; tell the user to install `gh` and run `gh auth login`.
- **No remote (or no GitHub remote)** → stop; there is nowhere to push.
- **Detached HEAD** (empty `$BRANCH`) → stop; ask the user to check out a branch.

---

## Step 2 — Resolve the Default Branch

Determine the repository's default branch on GitHub and call it `$DEFAULT`:

```bash
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
# Fallback (no gh / offline): git symbolic-ref --short refs/remotes/origin/HEAD  → strip the "origin/" prefix
```

**Guard:** if `$BRANCH` equals `$DEFAULT`, stop — you do not open a PR from the default branch to itself. Tell the user to create a feature branch first (`git checkout -b <name>`).

---

## Step 3 — Analyze Sync State

Refresh remote-tracking refs, then determine exactly what (if anything) needs pushing:

```bash
git fetch origin --quiet

# Is the branch on GitHub at all?
git ls-remote --heads origin "$BRANCH"          # empty output ⇒ branch missing from GitHub

# How many local commits aren't on the remote branch? (only meaningful if it exists)
git rev-list --count origin/"$BRANCH"..HEAD 2>/dev/null

# How many commits would the PR contain?
git rev-list --count "$DEFAULT".."$BRANCH"      # 0 ⇒ nothing to PR

# Working-tree changes (informational — this skill pushes commits, not uncommitted work)
git status --porcelain
```

Classify the branch into exactly one push case:
- **Missing from GitHub** → will `git push -u origin "$BRANCH"`.
- **Present with N unpushed commits** → will `git push`.
- **Present and fully in sync** → no push needed; proceed straight to the PR.

Stop / warn conditions:
- **0 commits between `$DEFAULT` and `$BRANCH`** → nothing to open a PR for; report and stop.
- **Uncommitted changes present** → do NOT auto-commit. Warn the user they won't be included and ask whether to continue with only what's committed.

---

## Step 4 — Check for an Existing PR, Otherwise Draft One

First, check whether an open PR already exists for this branch:

```bash
gh pr list --head "$BRANCH" --state open --json number,url --jq '.[0]'
```

- **A PR already exists** → do not create a new one. The plan becomes "push the missing commits to update the existing PR." Note its number and URL for the report.
- **No PR exists** → draft the PR content. Read the commits and the diff, then write the title and body yourself:

```bash
git log --oneline "$DEFAULT".."$BRANCH"
git diff "$DEFAULT"..."$BRANCH"
```

Write a concise, imperative **title** (≤ ~70 chars) summarizing the change, and a **body** with:
- **Summary** — what changed and why (1–3 sentences or bullets).
- **Changes** — notable edits, grouped if there are several.
- **Test plan** — how it was or should be verified (omit only if genuinely N/A).

End the body with:

```
🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

---

## Step 5 — Confirm the Plan

Present a single confirmation summarizing everything before any outward-facing action:

```
Branch:   <branch>  →  <default>
Push:     <"create branch on origin" | "N commit(s)" | "nothing — already in sync">
PR:       <"create new" | "update existing #<n> (<url>)">
Title:    <proposed title>
Body:
  <proposed body preview>

Proceed? [yes / edit / no]
```

Wait for the user's response:
- **`edit`** → revise the title, body, or scope and re-show the summary.
- Any affirmative (`yes`, `y`, `go`, `proceed`) → execute Step 6.
- **`no`** → stop without making any changes.

---

## Step 6 — Execute

Run only the actions the plan called for, in order:

```bash
# 1) Push — only if needed
git push -u origin "$BRANCH"     # branch was missing from GitHub
# — or —
git push                          # branch existed with unpushed commits

# 2) Create the PR — skip if updating an existing one
BODY_FILE=$(mktemp)
# …write the approved body into "$BODY_FILE"…
gh pr create --base "$DEFAULT" --head "$BRANCH" --title "<approved title>" --body-file "$BODY_FILE"
rm -f "$BODY_FILE"
```

`gh pr create` prints the new PR URL on success. Report the final PR URL to the user as a clickable link — the newly created PR, or the existing one that the push just updated.

If `git push` is **rejected** (the remote has commits you don't), stop and report — do not force-push. Ask the user to reconcile (`git pull --rebase`) and re-run.

---

## Step 7 — Capture Lessons

If creating this PR surfaced a **reusable, non-obvious, durable** insight (a repo's PR conventions, a recurring `gh` or push gotcha), record it via the Lesson Capture Procedure in the `using-assist-memory` skill — search first to dedup, then prefer `memory_update_lesson` over `memory_add_lesson`. Most runs produce nothing worth saving; that restraint is expected.

---

## Guidelines

- Push **only** when the branch is missing from GitHub or has unpushed commits — never re-push a branch that's already in sync.
- Never force-push, and never auto-commit working-tree changes — surface both situations to the user instead.
- Never open a PR from the default branch to itself; always guard on `$BRANCH != $DEFAULT`.
- If an open PR already exists for the branch, update it by pushing; do not create a duplicate.
- Assume the remote is `origin`; if `git remote` shows a different name, substitute it throughout.
- The PR base is always the repository's default branch resolved from GitHub — never assumed to be `main`.
- All outward-facing actions happen in Step 6 after a single confirmation; Steps 1–4 are read-only analysis.
