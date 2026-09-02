#!/usr/bin/env bash
# Story 2.2→3.1 — externalized app/shared-UI strings (NFR-6). Usage: check-externalized-strings.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-externalized-strings.mjs" "$TARGET_ROOT"
