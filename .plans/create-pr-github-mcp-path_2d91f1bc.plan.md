---
title: "Add a GitHub MCP execution path to create-pr and make remote-branch deletion best-effort"
type: "refactor"
created: "2026-06-01"
status: in-progress
related: ["improve-mcp-call-wrapper_1cf5556c.plan.md"]
---

# create-pr: GitHub MCP execution path

## Context

`skills/create-pr/SKILL.md` is written entirely around the `gh` CLI: Step 1 **stops** if `gh` is missing, and Steps 2/4/7/10 call `gh`. In sessions without `gh` but with the GitHub MCP server (e.g. Claude Code on the web) the skill can't run as written, and `--delete-branch` cleanup can't complete (MCP merge has no delete-branch option; the git proxy 403s on `git push --delete`). This reworks the skill to document a parallel **GitHub MCP** backend and make remote-branch deletion **best-effort**. Driving spec: assist-skill `obs_94954625f839`. Single file plus its SETUP. (v4.3 metadata bump is already applied/uncommitted on this branch.)

## Todos

- [x] Map every `gh` touchpoint in `skills/create-pr/SKILL.md` + its MCP equivalent → `## Notes`
- [ ] Add "GitHub backend (`gh` or MCP)" subsection with a gh→MCP mapping table after Step 1
- [ ] Update Step 1 preflight: proceed via MCP when `gh` is absent but MCP tools exist
- [ ] Update Step 2: default-branch fallback via `mcp__github__list_branches`
- [ ] Update Step 4: existing-PR check via `mcp__github__list_pull_requests`
- [ ] Update Step 7: PR creation via `mcp__github__create_pull_request`
- [ ] Update Step 10: squash-merge via `mcp__github__merge_pull_request`; note no delete-branch
- [ ] Update Step 11: make remote-branch deletion best-effort; report when it can't run
- [ ] Update `skills/create-pr/SETUP.md` requirements to note the GitHub-MCP alternative
- [ ] Update Guidelines; verify no unqualified `gh`-only path remains; confirm v4.3 (Verify)

## Notes

**Design:** keep `gh` as the **primary/default** path (most users have it); MCP is the documented alternative, not a rewrite. Avoid duplicating every command inline — one gh→MCP mapping table near the top, plus short parentheticals at the steps that matter (2/4/7/10) and the best-effort note at 11. Match house style (no `any`-style bloat; concise).

**gh touchpoints (to confirm in todo 1):** Step 1 (`gh auth status`, stop condition), Step 2 (`gh repo view … defaultBranchRef`), Step 4 (`gh pr list --head`), Step 7 (`gh pr create`), Step 10 (`gh pr merge --squash --delete-branch`, `--auto`), Guidelines bullet. SETUP.md (install/auth `gh`).

**gh → GitHub MCP mapping:**
- default branch → `mcp__github__list_branches` (or repo metadata); local `git symbolic-ref refs/remotes/origin/HEAD` is often unset, so don't rely on it.
- existing PR → `mcp__github__list_pull_requests` (`head: "<owner>:<branch>"`, `state: open`).
- create PR → `mcp__github__create_pull_request` (owner/repo/title/head/base/body).
- squash-merge → `mcp__github__merge_pull_request` (`merge_method: "squash"`) — **no delete-branch option**.

**Best-effort remote deletion (Step 11):** with `gh`, `--delete-branch` handles it. Via MCP there's no delete-branch, and `git push origin --delete <branch>` may 403 (restricted proxy). So: attempt remote deletion, but treat it as best-effort — if it can't be done, report that the merged remote branch remains and suggest the GitHub UI "Delete branch" or the repo's "auto-delete head branches" setting. Local `git branch -d` prune is unchanged (works even after squash).

**Type=refactor:** todo 1 is the Map (identify touchpoints before editing shared text); final todo is the Verify (grep for unqualified `gh`, re-read end-to-end). No code/tests — verification is a consistency review of the skill prose. Related: the wrapper plan from the same session (`improve-mcp-call-wrapper`).
