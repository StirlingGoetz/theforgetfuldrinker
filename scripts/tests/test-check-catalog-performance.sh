#!/usr/bin/env bash
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-catalog-performance.sh"
run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("committed receipt failed integrity: $run")
printf '%s' "$run" | grep -qE 'receipts checked=1' || failures+=("committed receipt has no positive counter")
selftest="$(bash "$gate" --selftest 2>&1)" || failures+=("strict judge selftest failed: $selftest")
printf '%s' "$selftest" | grep -qF 'checked=4' || failures+=("selftest has no positive counter")
for path in .maestro/catalog-performance.yaml scripts/e2e/run-catalog-performance-arm.sh apps/mobile/src/data/catalog-performance-device.ts; do
	[ -f "$REPO_ROOT/$path" ] || failures+=("native harness path missing: $path")
done
grep -qF 'check-catalog-performance.sh' "$REPO_ROOT/.github/workflows/ci.yml" || failures+=("CI does not name the Catalog performance gate")
grep -qF 'run-catalog-performance-arm.sh' "$REPO_ROOT/scripts/dev/test-e2e.sh" || failures+=("E2E wrapper does not expose the native Catalog arm")
for path in .maestro/shell-smoke.yaml .maestro/epic3-capture-budget.yaml scripts/e2e/run-shell-cold-start-arms.sh; do
	grep -qF 'Your catalog fills as you log pours.' "$REPO_ROOT/$path" && failures+=("obsolete Catalog placeholder remains in $path")
done
if [ "${#failures[@]}" -gt 0 ]; then printf 'FAIL [catalog-performance]: %s\n' "${failures[@]}" >&2; exit 1; fi
echo "PASS [catalog-performance]: receipts=1 selftest-arms=4 native-paths=3 obsolete-assertions=0"
