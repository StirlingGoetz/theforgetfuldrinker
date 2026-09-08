#!/usr/bin/env bash
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-catalog-performance.mjs" "$@"
