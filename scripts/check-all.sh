#!/usr/bin/env bash
# Runs every hygiene gate, then every story test (ATDD + hardening). Exit 1 if any fail.
# Single entry point for the terminal loop check (step 10) and Story 1.4 CI wiring.
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
rc=0
for gate in "$REPO_ROOT"/scripts/gates/check-*.sh; do
  echo "== gate: $(basename "$gate")"
  bash "$gate" "$REPO_ROOT" || rc=1
done
for test_script in "$REPO_ROOT"/scripts/tests/test-*.sh; do
  echo "== test: $(basename "$test_script")"
  bash "$test_script" || rc=1
done
if [ "$rc" -eq 0 ]; then echo "CHECK-ALL: PASS"; else echo "CHECK-ALL: FAIL" >&2; fi
exit "$rc"
