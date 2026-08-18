#!/usr/bin/env bash
# E2E suite, token-capped. The underlying runners (scripts/e2e/) are already fail-fast:
# hard boot/adb budgets, maestro halts on first failed flow. This wrapper adds the
# output cap: PASS line on green; failing names + diffs + 35-line tail on red.
# Usage: scripts/dev/test-e2e.sh [smoke|arms]   (default: smoke)
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"

SUITE="${1:-smoke}"
case "$SUITE" in
  smoke|android-smoke)      RUNNER="$REPO_ROOT/scripts/e2e/run-android-smoke.sh" ;;
  arms|store-native-arms)   RUNNER="$REPO_ROOT/scripts/e2e/run-store-native-arms.sh" ;;
  *) echo "unknown E2E suite '$SUITE' (expected: smoke|arms)" >&2; exit 2 ;;
esac

run_capped "e2e:$SUITE" -- bash "$RUNNER"
