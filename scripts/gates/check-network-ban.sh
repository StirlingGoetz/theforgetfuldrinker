#!/usr/bin/env bash
# Story 1.4 AC1/AC3 — no network layer in app code (constitution AD-1 gate).
# Usage: check-network-ban.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-network-ban.mjs" "$TARGET_ROOT"
