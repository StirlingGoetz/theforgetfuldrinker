#!/usr/bin/env bash
# Story 1.4 AC1/AC3 — no network layer in app code (constitution AD-1 gate).
# Usage: check-network-ban.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
# operational error contract: a missing target root is exit 2, never a finding
[ -d "$TARGET_ROOT" ] || { echo "ERROR: network-ban: target root missing: $TARGET_ROOT" >&2; exit 2; }
exec node "$SCRIPT_DIR/lib/check-network-ban.mjs" "$TARGET_ROOT"
