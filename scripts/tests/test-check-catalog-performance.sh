#!/usr/bin/env bash
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-catalog-performance.sh"
tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT
run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("committed receipt failed integrity: $run")
printf '%s' "$run" | grep -qE 'receipts checked=1' || failures+=("committed receipt has no positive counter")
selftest="$(bash "$gate" --selftest 2>&1)" || failures+=("strict judge selftest failed: $selftest")
printf '%s' "$selftest" | grep -qF 'checked=4' || failures+=("selftest has no positive counter")
receipt="$REPO_ROOT/_bmad-output/test-artifacts/catalog-performance-story-4-1.json"
source_head="$(node -e 'const r=require(process.argv[1]); process.stdout.write(r.sourceHead)' "$receipt")"
wrong="$tmpdir/wrong.json"
stale="$tmpdir/stale.json"
invalid_flow="$tmpdir/invalid-catalog-performance.yaml"
invalid_scroll_flow="$tmpdir/invalid-catalog-performance-scroll.yaml"
node - "$receipt" "$wrong" "ffffffffffffffffffffffffffffffffffffffff" <<'EOF'
const fs = require("node:fs");
const [source, target, sourceHead] = process.argv.slice(2);
const receipt = JSON.parse(fs.readFileSync(source, "utf8"));
receipt.sourceHead = sourceHead;
fs.writeFileSync(target, `${JSON.stringify(receipt)}\n`);
EOF
wrong_out="$(bash "$gate" --receipt "$wrong" "$REPO_ROOT" 2>&1)" && failures+=("unreachable sourceHead planted case passed")
printf '%s' "$wrong_out" | grep -qF 'sourceHead is not reachable' || failures+=("unreachable sourceHead case lacked named diagnostic: $wrong_out")
stale_head="$(git -C "$REPO_ROOT" rev-parse "$source_head^")"
node - "$receipt" "$stale" "$stale_head" <<'EOF'
const fs = require("node:fs");
const [source, target, sourceHead] = process.argv.slice(2);
const receipt = JSON.parse(fs.readFileSync(source, "utf8"));
receipt.sourceHead = sourceHead;
fs.writeFileSync(target, `${JSON.stringify(receipt)}\n`);
EOF
stale_out="$(bash "$gate" --receipt "$stale" "$REPO_ROOT" 2>&1)" && failures+=("reachable stale relevant-path sourceHead planted case passed")
printf '%s' "$stale_out" | grep -qF 'relevant-path bytes differ' || failures+=("stale relevant-path case lacked named diagnostic: $stale_out")
sed '/^[[:space:]]*visible:$/d' "$REPO_ROOT/.maestro/catalog-performance.yaml" > "$invalid_flow"
invalid_flow_out="$(bash "$gate" --flow "$invalid_flow" "$REPO_ROOT" 2>&1)" && failures+=("invalid direct-id extendedWaitUntil planted case passed")
printf '%s' "$invalid_flow_out" | grep -qF 'must nest catalog-performance-ready under visible.id' || failures+=("invalid extendedWaitUntil case lacked named diagnostic: $invalid_flow_out")
sed 's/duration: 100/duration: 1000/' "$REPO_ROOT/.maestro/catalog-performance-scroll.yaml" > "$invalid_scroll_flow"
invalid_scroll_out="$(bash "$gate" --scroll-flow "$invalid_scroll_flow" "$REPO_ROOT" 2>&1)" && failures+=("unbounded scroll-duration planted case passed")
printf '%s' "$invalid_scroll_out" | grep -qF 'bounded 100 ms upward fling' || failures+=("unbounded scroll-duration case lacked named diagnostic: $invalid_scroll_out")
parser_selftest="$(node "$REPO_ROOT/scripts/e2e/lib/parse-android-framestats.mjs" --selftest 2>&1)" || failures+=("Android framestats parser selftest failed: $parser_selftest")
printf '%s' "$parser_selftest" | grep -qF 'truncated-rejected=1' || failures+=("Android framestats parser did not prove truncation rejection: $parser_selftest")
for path in .maestro/catalog-performance.yaml .maestro/catalog-performance-scroll.yaml scripts/e2e/run-catalog-performance-arm.sh scripts/e2e/lib/parse-android-framestats.mjs apps/mobile/src/data/catalog-performance-device.ts; do
	[ -f "$REPO_ROOT/$path" ] || failures+=("native harness path missing: $path")
done
grep -qF 'check-catalog-performance.sh' "$REPO_ROOT/.github/workflows/ci.yml" || failures+=("CI does not name the Catalog performance gate")
grep -qF 'run-catalog-performance-arm.sh' "$REPO_ROOT/scripts/dev/test-e2e.sh" || failures+=("E2E wrapper does not expose the native Catalog arm")
for path in .maestro/shell-smoke.yaml .maestro/epic3-capture-budget.yaml scripts/e2e/run-shell-cold-start-arms.sh; do
	grep -qF 'Your catalog fills as you log pours.' "$REPO_ROOT/$path" && failures+=("obsolete Catalog placeholder remains in $path")
done
grep -qF 'catalogPerformanceTrial=$trial' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not request a distinct position reset before each trial")
grep -qF 'pm clear "$PKG"' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not isolate trials with a new owned app store")
grep -qF 'CATALOG_PERFORMANCE_NATIVE_READY_${catalogPerformanceTrial}' "$REPO_ROOT/apps/mobile/app/(tabs)/catalog.tsx" || failures+=("native harness position-ready marker is missing from the Catalog")
grep -qF 'catalogPerformanceRun=$trial' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not trigger the trial-bounded app scroll")
if [ "${#failures[@]}" -gt 0 ]; then printf 'FAIL [catalog-performance]: %s\n' "${failures[@]}" >&2; exit 1; fi
echo "PASS [catalog-performance]: receipts=1 selftest-arms=6 flow-shape-arms=3 provenance-arms=3 native-paths=5 reset-arms=4 obsolete-assertions=0"
