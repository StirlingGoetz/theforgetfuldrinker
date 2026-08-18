#!/usr/bin/env bash
# Integration/ATDD suite, token-capped, fail-fast (-x): halts at the FIRST failing
# gate or shell test, unlike scripts/check-all.sh which aggregates everything for CI.
# Output: one PASS line per script; on failure a capped digest (names + diffs + 35-line tail).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"

for script in "$REPO_ROOT"/scripts/gates/check-*.sh "$REPO_ROOT"/scripts/tests/test-*.sh; do
  name="$(basename "$script")"
  if [ -x "$script" ] || [[ "$script" == *.sh ]]; then
    if ! run_capped "$name" -- bash "$script" "$REPO_ROOT"; then
      echo "INTEGRATION: FAIL (bail=1, halted at $name)" >&2
      exit 1
    fi
  fi
done
echo "INTEGRATION: PASS"
