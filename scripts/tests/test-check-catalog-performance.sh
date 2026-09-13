#!/usr/bin/env bash
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-catalog-performance.sh"
tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT
run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("committed receipt failed integrity: $run")
printf '%s' "$run" | grep -qE 'receipts checked=1' || failures+=("committed receipt has no positive counter")
printf '%s' "$run" | grep -qF 'PASS integrity / DEFERRED performance' || failures+=("development result did not explicitly defer performance: $run")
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
printf '%s' "$stale_out" | grep -qF 'historical diagnostic does not match' || failures+=("stale relevant-path case lacked named diagnostic: $stale_out")
sed '/^[[:space:]]*visible:$/d' "$REPO_ROOT/.maestro/catalog-performance.yaml" > "$invalid_flow"
invalid_flow_out="$(bash "$gate" --flow "$invalid_flow" "$REPO_ROOT" 2>&1)" && failures+=("invalid direct-id extendedWaitUntil planted case passed")
printf '%s' "$invalid_flow_out" | grep -qF 'must nest catalog-performance-ready under visible.id' || failures+=("invalid extendedWaitUntil case lacked named diagnostic: $invalid_flow_out")
sed 's/duration: 100/duration: 1000/' "$REPO_ROOT/.maestro/catalog-performance-scroll.yaml" > "$invalid_scroll_flow"
invalid_scroll_out="$(bash "$gate" --scroll-flow "$invalid_scroll_flow" "$REPO_ROOT" 2>&1)" && failures+=("unbounded scroll-duration planted case passed")
printf '%s' "$invalid_scroll_out" | grep -qF 'bounded 100 ms UP fling' || failures+=("unbounded scroll-duration case lacked named diagnostic: $invalid_scroll_out")
parser_selftest="$(node "$REPO_ROOT/scripts/e2e/lib/parse-android-framestats.mjs" --selftest 2>&1)" || failures+=("Android framestats parser selftest failed: $parser_selftest")
printf '%s' "$parser_selftest" | grep -qF 'truncated-rejected=1' || failures+=("Android framestats parser did not prove truncation rejection: $parser_selftest")
for path in .maestro/catalog-performance.yaml .maestro/catalog-performance-scroll.yaml scripts/e2e/run-catalog-performance-arm.sh scripts/e2e/lib/parse-android-framestats.mjs apps/mobile/src/data/catalog-performance-device.ts; do
	[ -f "$REPO_ROOT/$path" ] || failures+=("native harness path missing: $path")
done
workflow_dir="$REPO_ROOT/.github/workflows-disabled"
[ ! -d "$REPO_ROOT/.github/workflows" ] || failures+=("owner-approved Actions pause has active workflow directory")
grep -qF 'check-catalog-performance.sh' "$workflow_dir/ci.yml" || failures+=("dormant CI does not name the Catalog performance gate")
grep -qF 'check-catalog-performance.sh --release' "$workflow_dir/release.yml" || failures+=("dormant release does not enforce RQ-4.1")
node - "$workflow_dir/release.yml" <<'EOF'
const fs = require('node:fs');
const flow = fs.readFileSync(process.argv[2], 'utf8');
const gate = flow.indexOf('check-catalog-performance.sh --release');
const publish = flow.indexOf('- name: "PUBLISH:');
if (gate < 0 || publish < 0 || gate >= publish) process.exit(1);
EOF
[ "$?" -eq 0 ] || failures+=("Catalog release gate must precede publish")
grep -qF 'run-catalog-performance-arm.sh' "$REPO_ROOT/scripts/dev/test-e2e.sh" || failures+=("E2E wrapper does not expose the native Catalog arm")
for path in .maestro/shell-smoke.yaml .maestro/epic3-capture-budget.yaml scripts/e2e/run-shell-cold-start-arms.sh; do
	grep -qF 'Your catalog fills as you log pours.' "$REPO_ROOT/$path" && failures+=("obsolete Catalog placeholder remains in $path")
done
grep -qF 'catalogPerformanceTrial=$trial' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not request a distinct position reset before each trial")
grep -qF 'pm clear "$PKG"' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not isolate trials with a new owned app store")
grep -qF 'CATALOG_PERFORMANCE_NATIVE_READY_${catalogPerformanceTrial}' "$REPO_ROOT/apps/mobile/app/(tabs)/catalog.tsx" || failures+=("native harness position-ready marker is missing from the Catalog")
grep -qF 'catalogPerformanceRun=$trial' "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh" || failures+=("native harness does not trigger the trial-bounded app scroll")
expect_rejection() {
	local label="$1" diagnostic="$2"; shift 2
	local output
	output="$(bash "$gate" "$@" "$REPO_ROOT" 2>&1)" && failures+=("$label planted case passed")
	printf '%s' "$output" | grep -qF "$diagnostic" || failures+=("$label lacked named rejection: $output")
}
requirement="$REPO_ROOT/docs/catalog-performance-release-requirement.json"
node - "$requirement" "$receipt" "$tmpdir" <<'EOF'
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const [requirementPath, receiptPath, dir] = process.argv.slice(2);
const requirement = JSON.parse(fs.readFileSync(requirementPath, 'utf8'));
const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'));
const write = (name, value) => fs.writeFileSync(path.join(dir, name + '.json'), JSON.stringify(value));
write('closed', {...requirement, status:'done'});
write('no-authorization', {...requirement, authorization:null});
write('relaxed', {...requirement, budgetMs:100});
write('qualification', {...requirement, qualificationReceipt:receiptPath});
write('unpinned', {...requirement, retainedDiagnostic:null});
write('null', null);
write('empty', {...receipt, frameCount:0, frameDurationsMs:[], measuredMeanMs:null, runs:[]});
write('malformed-runs', {...receipt, runs:{trial:1}});
write('exclusions', {...receipt, exclusions:[0]});
write('dishonest', {...receipt, status:'PASS'});
const trial = (number, value) => ({trial:number, capturedFrameCount:3, sourceFrameCount:3,
  frameCount:2, frameDurationsMs:[value,value], measuredMeanMs:value,
  status:value < 1000/60 ? 'PASS' : 'FAIL'});
const measured = (value) => ({...receipt, frameCount:6, frameDurationsMs:Array(6).fill(value),
  measuredMeanMs:value, status:value < 1000/60 ? 'PASS' : 'FAIL',
  runs:[1,2,3].map(number=>trial(number,value))});
write('boundary', measured(1000/60));
write('emulator-pass', {...measured(16), buildType:'debug', representative:true});
write('pending', {...receipt, status:'PRECONDITION-MISSING', corpusCount:0, frameCount:0,
  frameDurationsMs:[], measuredMeanMs:null, runs:[], observedPrerequisite:'test missing device'});
write('pending-requirement', {...requirement, retainedDiagnostic:{...requirement.retainedDiagnostic,
  sha256:createHash('sha256').update(fs.readFileSync(path.join(dir,'pending.json'))).digest('hex')}});
fs.writeFileSync(path.join(dir,'invalid.json'), '{');
EOF
expect_rejection 'absent deferral' 'deferral missing or invalid JSON' --requirement "$tmpdir/absent.json"
expect_rejection 'malformed deferral' 'deferral missing or invalid JSON' --requirement "$tmpdir/invalid.json"
expect_rejection 'status-only waiver' 'status alone cannot qualify performance' --requirement "$tmpdir/closed.json"
expect_rejection 'missing authorization' 'explicit founder authorization' --requirement "$tmpdir/no-authorization.json"
expect_rejection 'relaxed target' 'preserve the strict budget' --requirement "$tmpdir/relaxed.json"
expect_rejection 'qualification claim' 'cannot claim performance qualification' --requirement "$tmpdir/qualification.json"
expect_rejection 'unpinned historical evidence' 'must pin the retained diagnostic' --requirement "$tmpdir/unpinned.json"
expect_rejection 'pending release' 'RQ-4.1 is open' --release
expect_rejection 'status-only release' 'status alone cannot qualify performance' --release --requirement "$tmpdir/closed.json"
expect_rejection 'emulator PASS release' 'RQ-4.1 is open' --release --receipt "$tmpdir/emulator-pass.json"
expect_rejection 'empty receipt' 'frame series is empty' --receipt "$tmpdir/empty.json"
expect_rejection 'null receipt' 'receipt must be a JSON object' --receipt "$tmpdir/null.json"
expect_rejection 'malformed runs' 'exactly three bounded runs' --receipt "$tmpdir/malformed-runs.json"
expect_rejection 'excluded frames' 'whole-series evidence cannot exclude frames' --receipt "$tmpdir/exclusions.json"
expect_rejection 'dishonest native PASS' 'does not match strict judge' --receipt "$tmpdir/dishonest.json"
expect_rejection 'strict threshold equality' 'VIOLATION:' --require-native --receipt "$tmpdir/boundary.json"
expect_rejection 'native prerequisite missing' 'cannot satisfy the native gate' --require-native --receipt "$tmpdir/pending.json"
expect_rejection 'historical FAIL is not current qualification' 'relevant-path bytes differ' --require-native
pending_out="$(bash "$gate" --receipt "$tmpdir/pending.json" --requirement "$tmpdir/pending-requirement.json" "$REPO_ROOT" 2>&1)" || failures+=("valid pinned pending diagnostic failed development integrity: $pending_out")
printf '%s' "$pending_out" | grep -qF 'PASS integrity / DEFERRED performance' || failures+=("pending diagnostic did not explicitly defer performance: $pending_out")
if [ "${#failures[@]}" -gt 0 ]; then printf 'FAIL [catalog-performance]: %s\n' "${failures[@]}" >&2; exit 1; fi
echo "PASS [catalog-performance]: receipts=1 selftest-arms=6 flow-shape-arms=3 provenance-arms=3 native-paths=5 reset-arms=4 deferral-release-shape-arms=19 obsolete-assertions=0"
