#!/usr/bin/env bash
# Integration-discovered, local-only website regression adapter.
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
exec node "$REPO_ROOT/scripts/tests/lib/public-website-regression.mjs" "${1:-$REPO_ROOT}"
