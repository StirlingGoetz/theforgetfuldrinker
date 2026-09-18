#!/usr/bin/env bash
# Story 1.4 GATE — palette governance structure (filename/layout/exports/consumer rule).
# Usage: check-palette-structure.sh [target-root] | --selftest | --plant import|consumer
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-palette-structure.mjs" "$@"
