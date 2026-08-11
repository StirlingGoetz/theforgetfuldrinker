#!/usr/bin/env bash
# AC4 — public-entry imports only. Usage: check-import-boundaries.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-import-boundaries.mjs" "$TARGET_ROOT"
