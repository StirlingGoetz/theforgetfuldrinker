#!/usr/bin/env bash
# Story 2.1 AC2 — ui-native token-only styling. Usage: check-token-only-styling.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-token-only-styling.mjs" "$TARGET_ROOT"
