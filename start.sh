#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

if command -v corepack >/dev/null 2>&1; then
  # Tauri also runs "pnpm dev" in a child process.
  SHIM_DIR="$SCRIPT_DIR/.corepack.local"
  mkdir -p "$SHIM_DIR"
  corepack enable --install-directory "$SHIM_DIR" pnpm
  export PATH="$SHIM_DIR:$PATH"
elif ! command -v pnpm >/dev/null 2>&1; then
  echo "未找到 Corepack 或 pnpm，请先安装其中一个。" >&2
  exit 1
fi

if [[ ! -x node_modules/.bin/tauri || ! -x node_modules/.bin/vite ]]; then
  echo "正在安装项目依赖..."
  pnpm install
fi

exec pnpm tauri dev "$@"
