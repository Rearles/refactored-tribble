---
name: new-branch
description: Create a fresh feature branch off an up-to-date copy of the repository's default branch — resolve the default branch from GitHub, check it out, pull the latest from origin, then branch off it. Use when the user asks to "make a new branch", "start a branch", "create a feature branch", "branch off main/default", or whenever you are about to begin a new unit of work that should not build on a stale base.
---

# New Branch

Start a new feature branch from a freshly-pulled copy of the repository's default branch, so work never begins on a stale base.

## Metadata

| Field | Value |
|---|---|
| Version | 1.2 |
| Updated | 2026-08-18 |

Versioning: increment the minor version for additive changes (new steps, new guidance); increment the major version for breaking changes (removed steps, renamed fields, changed required behaviour).

---

## Step 1 — Gather Context & Preflight

First, query assist-memory for relevant lessons:

```
memory_relevant_lessons({
  task_description: "create a new feature branch off the up-to-date default branch"
})
```

Apply returned lessons (e.g. a repo's branch-naming convention). Call `memory_record_used({ id })` for each lesson that shapes your decisions.

Then verify the environment. Stop with a clear message if any check fails:

```bash
git rev-parse --is-inside-work-tree    # must be inside a git repo
git remote -v                          # a remote must exist (assume 'origin' below; substitute if different)
git status --porcelain                 # working-tree state — see the guard below
```

**Stop conditions:**
- **Not a git repo** → stop.
- **No remote (or no GitHub remote)** → stop; there is nothing to pull from.
- **Dirty working tree** (`git status --porcelain` is non-empty) → stop and surface the changes. Switching branches with uncommitted work risks losing or dragging it onto the new branch. Ask the user to commit, stash, or discard first — do not silently `git stash`.

---

## Step 2 — Resolve the Default Branch

Determine the repository's default branch on GitHub and call it `$DEFAULT` — never assume it is `main`:

```bash
gh repo view --json defaultBranchRef --jq .defaultBranchRef.name
# Fallback (no gh / offline): git symbolic-ref --short refs/remotes/origin/HEAD  → strip the "origin/" prefix
```

This is the branch you will base the new work on.

---

## Step 3 — Determine the New Branch Name

Settle on the new branch name before touching git:

- If the user supplied a name, use it (normalize to the repo's convention if one is known — e.g. `kebab-case`, or a `feature/…` prefix).
- If they did not, propose a short, descriptive `kebab-case` name from the task at hand and confirm it.

**Guard:** check the name does not already exist locally or on origin:

```bash
git rev-parse --verify --quiet "<name>"          # non-empty ⇒ exists locally
git ls-remote --heads origin "<name>"            # non-empty ⇒ exists on origin
```

If the branch already exists locally or on origin, offer two options:

```
Branch '<name>' already exists. Reuse it?
  [checkout] → git checkout <name>, then sync with origin if it exists remotely
  [new-name] → cancel and choose a different branch name
```

If the user chooses `checkout`, run:
```bash
git checkout "<name>"
git pull --ff-only origin "<name>" 2>/dev/null || true  # sync if it exists on origin; ignore if not
```

---

## Step 4 — Sync the Default Branch and Branch Off It

Check out the default branch, fast-forward it to match origin, then create the new branch from that up-to-date tip:

```bash
git checkout "$DEFAULT"
git pull --ff-only origin "$DEFAULT"   # bring local default up to date with origin
git checkout -b "<name>"               # new branch starts from the freshly-pulled default
```

Using `--ff-only` keeps the pull honest: if local `$DEFAULT` has diverged from origin (it shouldn't, for a branch you only ever pull), the pull fails loudly instead of creating a merge commit.

**If the pull fails** with `fatal: Not possible to fast-forward, aborting`, the local `$DEFAULT` has diverged from `origin/$DEFAULT`. Stop and report:

```
The default branch has diverged from origin. Options to resolve:
  [reset]  → git reset --hard origin/$DEFAULT (discards local commits on default — use only if certain)
  [rebase] → git rebase origin/$DEFAULT (replays local commits — safer, preserves history)
  [abort]  → cancel and manually resolve the divergence

Choose how to proceed:
```

Once resolved, retry `git pull --ff-only`, then proceed with creating the new branch.

Confirm the result and report it to the user:

```bash
git status -sb                          # shows the new branch and its (absent) upstream
git log --oneline -1                    # the commit the branch starts from = origin's default tip
```

The new branch has no upstream yet; that is expected — `create-pr` sets `origin` as upstream on the first push.

---

## Step 5 — Capture Skill Observations (using-assist-skill)

Separately from any lesson about the *work*, ask whether **this skill itself** surfaced something worth improving — a missing case, friction, or an optimization. If it clears the `using-assist-skill` bar (about the skill not the task, actionable, durable), record it through that skill's capture procedure: search the backlog first to dedup (`skill_search_observations`), then prefer `skill_update_observation` over `skill_capture_observation`. Most runs surface nothing — that restraint is expected.

---

## Step 6 — Capture Lessons (using-assist-memory)

If this run surfaced a reusable, non-obvious, durable insight about branching workflows or naming conventions, record it via the Lesson Capture Procedure in `using-assist-memory` (search first to dedup, prefer `memory_update_lesson` over `memory_add_lesson`). Most runs produce nothing worth saving — silent restraint is correct.

---

## Guidelines

- Always branch off a **freshly-pulled** default branch, never off whatever happens to be checked out — that is the whole point of this skill.
- Resolve the default branch dynamically from GitHub (`$DEFAULT`); never hardcode `main`. A repo's default may be `master`, `develop`, or anything else.
- Never switch branches over a dirty working tree without the user's say-so; surface uncommitted changes and let them decide (commit / stash / discard).
- Use `git pull --ff-only` so a divergent local default fails loudly instead of silently creating a merge commit.
- Assume the remote is `origin`; if `git remote` shows a different name, substitute it throughout.
- Don't set an upstream or push here — branch creation is local; `create-pr` handles the first push and upstream.
