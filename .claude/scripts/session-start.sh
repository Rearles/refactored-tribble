#!/usr/bin/env bash
# Runs at the start of every Claude Code session (registered as a SessionStart hook).
# 1. Builds every MCP server under mcp-servers/ if its dist/index.js is absent.
# 2. Generates .mcp.json so Claude Code registers every server (project scope).
# 3. Symlinks every skill from skills/ into ~/.claude/skills/.
# Approval of the project-scoped servers is granted once, repo-wide, via
# "enableAllProjectMcpServers" in .claude/settings.json.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# ── 1. Build each MCP server if needed ──────────────────────────────────────
# Loops over every server directory so new servers (assist-skill, future ones)
# are picked up automatically without editing this script.
for mcp_dir in "$REPO_ROOT/mcp-servers"/*/; do
  name=$(basename "$mcp_dir")
  # Rebuild when dist/index.js is missing OR older than any source/config
  # file. An existence-only check once kept a cached pre-migration build
  # running (assist-memory silently wrote to the local file instead of
  # Turso), so staleness matters as much as presence.
  if [ ! -f "$mcp_dir/dist/index.js" ] || \
     [ -n "$(find "$mcp_dir/src" "$mcp_dir/package.json" "$mcp_dir/package-lock.json" "$mcp_dir/tsconfig.json" \
              -newer "$mcp_dir/dist/index.js" -print -quit 2>/dev/null)" ]; then
    echo "[session-start] Building $name MCP server..."
    (cd "$mcp_dir" && npm install --silent && npm run build --silent)
    echo "[session-start] Build complete: $mcp_dir/dist/index.js"
  else
    echo "[session-start] $name already built — skipping."
  fi
done

# ── 2. Generate .mcp.json ────────────────────────────────────────────────────
# Derives the project-scoped MCP registration from whatever lives in
# mcp-servers/, so a new server needs no manual config — drop it in, and the
# next session builds it (step 1) and registers it here. Paths are absolute and
# computed from REPO_ROOT, so the file stays correct wherever the repo is cloned.
# Only rewrites the file when the content actually changes, to avoid git churn.
REPO_ROOT="$REPO_ROOT" node <<'NODE'
const fs = require('fs');
const path = require('path');
const root = process.env.REPO_ROOT;
const serversDir = path.join(root, 'mcp-servers');
const mcpServers = {};
for (const name of fs.readdirSync(serversDir).sort()) {
  if (!fs.statSync(path.join(serversDir, name)).isDirectory()) continue;
  mcpServers[name] = {
    type: 'stdio',
    command: 'node',
    args: [path.join(serversDir, name, 'dist', 'index.js')],
    env: {},
  };
}
const out = path.join(root, '.mcp.json');
const json = JSON.stringify({ mcpServers }, null, 2) + '\n';
let prev = '';
try { prev = fs.readFileSync(out, 'utf8'); } catch {}
if (prev !== json) {
  fs.writeFileSync(out, json);
  console.log('[session-start] Wrote .mcp.json (' + Object.keys(mcpServers).length + ' server(s))');
} else {
  console.log('[session-start] .mcp.json already up to date');
}
NODE

# ── 3. Symlink skills ────────────────────────────────────────────────────────
mkdir -p "$HOME/.claude/skills"
for skill_dir in "$REPO_ROOT/skills"/*/; do
  name=$(basename "$skill_dir")
  target="$HOME/.claude/skills/$name"
  if [ ! -e "$target" ]; then
    ln -s "$skill_dir" "$target"
    echo "[session-start] Linked skill: $name"
  fi
done

echo "[session-start] Done."
