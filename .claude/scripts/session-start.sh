#!/usr/bin/env bash
# Runs at the start of every Claude Code session (registered as a SessionStart hook).
# 1. Builds the assist-memory MCP server if dist/index.js is absent.
# 2. Symlinks every skill from skills/ into ~/.claude/skills/.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

# ── 1. Build assist-memory if needed ────────────────────────────────────────
MCP_DIR="$REPO_ROOT/mcp-servers/assist-memory"
if [ ! -f "$MCP_DIR/dist/index.js" ]; then
  echo "[session-start] Building assist-memory MCP server..."
  (cd "$MCP_DIR" && npm install --silent && npm run build --silent)
  echo "[session-start] Build complete: $MCP_DIR/dist/index.js"
else
  echo "[session-start] assist-memory already built — skipping."
fi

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
