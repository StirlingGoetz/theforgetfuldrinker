#!/usr/bin/env bash
# Default: development integrity with explicit RQ-4.1 deferral, never performance PASS.
# --require-native: unchanged strict/current-source emulator diagnostic judgment.
# --receipt: retained Perfetto claims may pass measured scope only; release stays HOLD.
# --release: refuses unsupported candidate/interactive qualification.
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-catalog-performance.mjs" "$@"
