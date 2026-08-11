#!/usr/bin/env bash
# AC3 — no circular workspace dependencies. Usage: check-circular-deps.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-circular-deps.mjs" "$TARGET_ROOT"
