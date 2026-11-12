#!/usr/bin/env bash
# Isolated Infinite adapter dependency age, integrity, closure, and audit.
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$SCRIPT_DIR/lib/check-infinite-header-timeout-dependencies.mjs" "$@"
