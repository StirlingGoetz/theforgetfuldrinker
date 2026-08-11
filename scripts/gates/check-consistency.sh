#!/usr/bin/env bash
# AC5/AC6 — package consistency (scripts, naming, tsconfig chain, Biome, turbo). Usage: check-consistency.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-consistency.mjs" "$TARGET_ROOT"
