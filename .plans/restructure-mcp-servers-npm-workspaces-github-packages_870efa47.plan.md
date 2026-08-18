---
title: "Restructure mcp-servers into npm workspaces, fix shared-helpers build, publish to GitHub Packages"
type: "refactor"
created: "2026-08-18"
status: in-progress
related: ["improve-mcp-server-assist-memory_3c7d9a1.plan.md", "improve-mcp-server-assist-project_3c7d9a2.plan.md", "improve-mcp-server-assist-skill_3c7d9a3.plan.md", "phase-1-audit-all-skills-mcp-servers_41d29a1e.plan.md"]
---

# Restructure mcp-servers into npm workspaces, fix shared-helpers build, publish to GitHub Packages

## Context

The shared-helpers refactor doesn't build: each server's `tsconfig.json` has `rootDir: "./src"`, which excludes the sibling `mcp-servers/shared/helpers.ts`, and three call sites still reference removed per-server formatter functions. User decided to fix this by making `mcp-servers/` a real npm workspaces root with `shared` as a linked package (`@rearles/mcp-shared`), and to additionally set up (but not execute) publishing to GitHub Packages under the `@rearles` scope so other repos can `npm install` these servers instead of using absolute-path `.mcp.json` entries. GitHub repo confirmed as `Rearles/refactored-tribble` via `git remote -v`.

## Todos

- [x] Map `shared/helpers.ts` importers — `grep -rl "shared/helpers" mcp-servers/*/src` confirms only 3 consumers
- [x] Move `shared/helpers.ts` → `shared/src/helpers.ts`; add `shared/package.json` (name `@rearles/mcp-shared`, `main`/`types` → `dist/`, `build` script, `publishConfig.registry` → `https://npm.pkg.github.com`) and `shared/tsconfig.json`
- [x] Create `mcp-servers/package.json` workspace root — `workspaces: ["shared","assist-memory","assist-project","assist-skill"]`; `build` script runs `shared` first, then the 3 servers sequentially (not `--workspaces` parallel — order isn't guaranteed)
- [x] Add `@rearles/mcp-shared` dependency + `publishConfig.registry` (`https://npm.pkg.github.com`) to all 3 servers' `package.json`
- [x] Update `assist-memory/src/index.ts` — import from `@rearles/mcp-shared`, fix line 205 `formatLessonMarkdown` → `formatMarkdown(lesson, lesson.title)`
- [x] Update `assist-project/src/index.ts` — import from `@rearles/mcp-shared`, fix line 209 `formatFactMarkdown` → `formatMarkdown(fact, fact.key)`
- [x] Update `assist-skill/src/index.ts` — import from `@rearles/mcp-shared`, fix line 227 `formatObservationMarkdown` → `formatMarkdown(obs, obs.summary)`
- [x] Run `npm install` at `mcp-servers/` root **under Node 22** (`nvm use 22.22.3`) — verify `node_modules/@rearles/mcp-shared` is a symlink and `better-sqlite3` didn't get rebuilt against the wrong ABI
- [x] Build `shared` then all 3 servers, also under Node 22 — verify `dist/index.js` current for each
- [x] Run `smoke-test` for all 3 servers (Node 22) — verify no regressions
- [x] Run live protocol test (`tools/list` JSON-RPC) for all 3 servers — confirm all expected tool names present
- [x] Verify `.mcp.json` still points at the nvm Node 22 binary and the new `dist/index.js` paths after the restructure
- [ ] Document GitHub Packages one-time auth in `mcp-servers/README.md`: `~/.npmrc` needs BOTH the PAT (`//npm.pkg.github.com/:_authToken=...`) AND the scope mapping (`@rearles:registry=https://npm.pkg.github.com`) — without the scope line, installs still hit the public registry and 404. Note publish order: `shared` before the 3 dependent servers.

## Notes

- **Field names for `formatMarkdown(entity, heading)`** confirmed from source: lesson → `title`, fact → `key`, observation → `summary`.
- **Do NOT run `npm publish`** — requires the user's GitHub PAT with `write:packages`. This plan only sets up `package.json`/`publishConfig` correctly and documents the steps; the user runs the actual publish.
- **Why npm workspaces fixes the build**: once `@rearles/mcp-shared` is a real workspace package, servers import it by package name (resolved via the `node_modules` symlink npm creates), which is never subject to a server's own `rootDir` check — that check only applies to relative-path source files pulled directly into the compilation.
- **Bin field**: `assist-memory/package.json` already has `"bin": {"assist-memory-mcp-server": "dist/index.js"}` — same pattern needed for `assist-project` and `assist-skill` so `npx @rearles/<pkg>` works post-publish.
- Skills-as-plugin packaging is tracked separately (research in flight); not part of this plan.
- Supersedes the "rebuild + smoke-test" remainder of the three original per-server improve plans (3c7d9a1/2/3) — those predate the discovery that the refactor didn't actually build.
- **Node 22 pin is critical, not optional.** Per memory `assist-memory-node22-abi`: `better-sqlite3` (assist-memory's storage layer) is only ABI-compatible with Node 22 on this machine; the default Node 24 crashes it with `ERR_DLOPEN_FAILED`, and this Mac's clang is too old to rebuild against Node 24. Workspace hoisting changes install location, so the Node version at install/build time must be pinned explicitly, not left to whatever's on PATH.
- `.mcp.json`'s Node-22-path fix was unrelated pre-existing WIP, already committed separately (`f0ace0d`) before this plan — the new "verify .mcp.json" todo just confirms the restructure didn't disturb it.
- **Deviation found during todo 5:** `formatMarkdown`'s original signature (`entity: Record<string, unknown>`) rejects plain interfaces like `ScoredLesson` under strict TS ("index signature missing"). Fixed at the root in `shared/src/helpers.ts`: parameter is now `entityIn: object`, narrowed to `Record<string, unknown>` in one internal `as` cast. Callers pass domain types directly, unchanged from what todos 5-7 already specify.
- **Deviation found during todo 9:** all 3 servers had a pre-existing latent `noUnusedLocals` violation — `import type { X, ScoredX } from "./types.js"` where neither type name is referenced anywhere else in the file. Masked before now by the module-resolution error (build never got far enough to hit it). Removed all 3 unused type imports; no other change.
