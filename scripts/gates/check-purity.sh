#!/usr/bin/env bash
# AC5 + Story 2.1 AC1 — domain/validation/design-tokens purity. Usage: check-purity.sh [target-root]
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TARGET_ROOT="${1:-$(cd "$SCRIPT_DIR/../.." && pwd)}"
exec node "$SCRIPT_DIR/lib/check-purity.mjs" "$TARGET_ROOT"
