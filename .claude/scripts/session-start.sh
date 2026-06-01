#!/usr/bin/env bash
# Runs at the start of every Claude Code session (registered as a SessionStart hook).
# 1. Builds every MCP server under mcp-servers/ if its dist/index.js is absent.
# 2. Symlinks every skill from skills/ into ~/.claude/skills/.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# ── 1. Build each MCP server if needed ──────────────────────────────────────
# Loops over every server directory so new servers (assist-skill, future ones)
# are picked up automatically without editing this script.
for mcp_dir in "$REPO_ROOT/mcp-servers"/*/; do
  name=$(basename "$mcp_dir")
  if [ ! -f "$mcp_dir/dist/index.js" ]; then
    echo "[session-start] Building $name MCP server..."
    (cd "$mcp_dir" && npm install --silent && npm run build --silent)
    echo "[session-start] Build complete: $mcp_dir/dist/index.js"
  else
    echo "[session-start] $name already built — skipping."
  fi
done

# ── 2. Symlink skills ────────────────────────────────────────────────────────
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
