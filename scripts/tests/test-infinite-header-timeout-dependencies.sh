#!/usr/bin/env bash
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-infinite-header-timeout-dependencies.sh"
expect_pass "$GATE" "--selftest" "Infinite dependency gate: closed deterministic cases"
if out="$(bash "$GATE" --plant bad-lock 2>&1)"; then
  FAILURES+=("planted bad-lock unexpectedly passed")
elif ! printf '%s' "$out" | grep -qF 'VIOLATION: tools/opencode-infinite-header-timeout/package-lock.json: Missing or invalid SHA-512'; then
  FAILURES+=("planted bad-lock failed without naming its invalid integrity")
fi
if ! node "$REPO_ROOT/tools/opencode-infinite-header-timeout/verify-dependencies.mjs" ready; then
  FAILURES+=("Run the isolated adapter install command before the focused or full gate in a fresh or moved checkout")
  summarize "Infinite adapter setup prerequisite"
fi
if ! timeout 60 node --test "$REPO_ROOT"/tools/opencode-infinite-header-timeout/*.test.mjs "$REPO_ROOT/scripts/tests/infinite-header-timeout-config.test.mjs"; then
  FAILURES+=("Infinite adapter focused behavioral and setup suites failed")
fi
summarize "Infinite adapter dependency gate"
