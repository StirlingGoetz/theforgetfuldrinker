#!/usr/bin/env bash
# AC1 — skeleton shape + exact foundation pins. Usage: check-skeleton-shape.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-skeleton-shape.mjs" "$TARGET_ROOT"
