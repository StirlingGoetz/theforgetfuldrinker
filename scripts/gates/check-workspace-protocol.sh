#!/usr/bin/env bash
# AC2 — internal deps use workspace:* only. Usage: check-workspace-protocol.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-workspace-protocol.mjs" "$TARGET_ROOT"
