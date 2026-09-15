#!/usr/bin/env bash
# Complete deterministic loop qualification through the project's capped runner.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
cd "$REPO_ROOT"
run_capped "implementation-loop self-test" -- node scripts/implementation-loop-self-test.mjs
