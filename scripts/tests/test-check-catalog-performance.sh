#!/usr/bin/env bash
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-catalog-performance.sh"
tmpdir="$(mktemp -d /tmp/story84-catalog.XXXXXX)" || exit 1
cleanup_fixture_root() {
  local status=$?
  rm -rf -- "$tmpdir" || { echo 'FAIL [catalog-fixture-cleanup]' >&2; status=1; }
  [ ! -e "$tmpdir" ] || { echo 'FAIL [catalog-fixture-cleanup]: root remains' >&2; status=1; }
  exit "$status"
}
trap cleanup_fixture_root EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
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
# Story 8.4: one authentic retained projection, then one-cause mutations.
# The decision-only numeric boundary controls below never admit a measurement.
node --input-type=module - "$REPO_ROOT" "$tmpdir" <<'STORY84_CATALOG' || failures+=("Story 8.4 retained Perfetto acceptance RED")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
const root = path.resolve(process.argv[2]), scratch = process.argv[3];
const libUrl = pathToFileURL(path.join(root, 'scripts/gates/lib/')).href;
const resolveLocalImports = source => source.replaceAll('from "./', 'from "' + libUrl);
const rel = '_bmad-output/test-artifacts/perfetto-performance-20261116.json';
const bytes = fs.readFileSync(path.join(root, rel));
const record = JSON.parse(bytes);
const measurement = {
  date:record.date, sourceCommit:record.measuredSourceCommit, apkSha256:record.apkSha256,
  archiveSha256:record.evidence.archiveSha256, traces:record.evidence.traces, queries:record.evidence.queries,
  traceProcessorVersion:record.evidence.traceProcessorVersion, traceProcessorSha256:record.evidence.traceProcessorSha256,
  method:record.method, build:record.build, device:record.device, workload:record.workload,
  startup:record.startup, trials:record.trials, matchedFrames:record.matchedFrames,
};
const good = { schemaVersion:1, kind:'retained-perfetto',
  retainedRecord:{path:rel, sha256:createHash('sha256').update(bytes).digest('hex')},
  measurement, candidateEquivalence:{status:'UNKNOWN',bridge:null} };
const common = { schemaVersion:1, kind:'retained-perfetto', candidateEquivalence:'UNKNOWN',
  interactiveStartup:'UNMEASURED', rq4_1:'OPEN', release:'HOLD', invitations:'HOLD' };
const accepted = { ...common, retained:{
  firstDisplay:{status:'ACCEPTED_MEASURED',metric:'time-to-initial-display',valueMs:374.97701},
  scrollTrials:{status:'ACCEPTED_MEASURED',trials:3,frames:3651},
}, reason:'retained-measurement-only', checked:{receipts:1,trials:3,frames:3651} };
let sequence = 0;
function invoke(mutate = () => {}, {release=false, native=false, absent=false, invalid=false,
  missingRecord=false, forgedRecord=false, source='reachable', human=true, library=null} = {}) {
  const dir = path.join(scratch, `perfetto-${++sequence}`);
  fs.mkdirSync(path.join(dir, 'docs'), {recursive:true});
  fs.mkdirSync(path.dirname(path.join(dir, rel)), {recursive:true});
  if (!missingRecord) fs.writeFileSync(path.join(dir, rel), bytes);
  fs.copyFileSync(path.join(root,'docs/catalog-performance-release-requirement.json'), path.join(dir,'docs/catalog-performance-release-requirement.json'));
  if (human) fs.copyFileSync(path.join(root,'docs/catalog-performance-release-requirement.md'), path.join(dir,'docs/catalog-performance-release-requirement.md'));
  // Read-only source lookup; no scratch Git lifecycle, commit or foreign checkout.
  const env = {...process.env};
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  if (source === 'reachable') fs.symlinkSync(path.join(root,'.git'), path.join(dir,'.git'));
  else {
    assert.equal(path.relative(root,dir).startsWith('..'),true,'source fixture outside repository');
    env.GIT_CEILING_DIRECTORIES = scratch;
    if (source === 'empty-repository') {
      const init = spawnSync('git',['init','--quiet',dir],{cwd:scratch,env,encoding:'utf8'});
      assert.equal(init.status,0,'isolated empty Git repository initialized');
    }
  }
  const receipt = structuredClone(good);
  mutate(receipt);
  if (forgedRecord) {
    const forged = structuredClone(record);
    forged.startup.timeToInitialDisplayMs = 1;
    const forgedBytes = JSON.stringify(forged);
    fs.writeFileSync(path.join(dir,rel),forgedBytes);
    receipt.retainedRecord.sha256 = createHash('sha256').update(forgedBytes).digest('hex');
    receipt.measurement.startup.timeToInitialDisplayMs = 1;
  }
  const file = path.join(dir, 'receipt.json');
  if (!absent) fs.writeFileSync(file, invalid ? '{' : JSON.stringify(receipt));
  const result = spawnSync(library ? process.execPath : 'bash',
    [library ?? path.join(root,'scripts/gates/check-catalog-performance.sh'),
    ...(release ? ['--release'] : []), ...(native ? ['--require-native'] : []), '--receipt', file, dir],
    {cwd:dir,env,encoding:'utf8',timeout:10000});
  assert.equal(result.error, undefined, 'Catalog CLI completed');
  assert.equal(result.signal, null, 'Catalog CLI not interrupted');
  const text = result.stdout + result.stderr;
  const lines = result.stdout.split(/\r?\n/).filter(line=>line.startsWith('PERFORMANCE_RESULT='));
  assert.equal(lines.length, 1, 'PERFORMANCE_RESULT: exactly one machine summary required');
  return {status:result.status, text, summary:JSON.parse(lines[0].slice('PERFORMANCE_RESULT='.length))};
}
function refused(result, reason) {
  assert.equal(result.status,1);
  assert.deepEqual(result.summary,{...common,retained:null,reason,checked:{receipts:1,trials:0,frames:0}});
  assert.match(result.text,new RegExp(`VIOLATION: ${reason}`));
}
test('G01 valid-scoped-benchmark accepts exact retained first display and three trials only', () => {
  const result = invoke();
  assert.equal(result.status, 0);
  assert.deepEqual(result.summary, accepted);
  assert.match(result.text, /^PASS measured \/ RELEASE HOLD: first display and 3 scroll trials; candidate UNKNOWN; interactive UNMEASURED; RQ-4.1 OPEN; invitations HOLD$/m);
});
test('G01 retained acceptance remains distinct from real release HOLD', () => {
  const result = invoke(()=>{}, {release:true});
  assert.equal(result.status, 1);
  assert.deepEqual(result.summary, {...accepted,reason:'release-qualification-unproven'});
  assert.match(result.text, /VIOLATION: release-qualification-unproven/);
});
for (const release of [false,true]) {
  test(`G04 authentic retained native refusal release=${release}`,()=>
    refused(invoke(()=>{},{native:true,release}),'retained-not-legacy-native'));
  test(`G09 explicit retained missing human tracker release=${release}`,()=>
    refused(invoke(()=>{},{human:false,release}),'release-lineage-mismatch'));
}
for (const source of ['non-repository','empty-repository']) {
  test(`G04 authentic unchanged retained source unavailable in ${source}`,()=>
    refused(invoke(()=>{},{source}),'retained-source-mismatch'));
}
const production = fs.readFileSync(path.join(root,'scripts/gates/lib/check-catalog-performance.mjs'),'utf8');
// DIAGNOSTIC TEST ONLY: alter one converted caller input AFTER authentic full
// identity/digest/projection admission. Historical receipt/record bytes stay exact.
// These controls exercise the actual CLI conversion and rejection path, never
// purport to supply a newly measured or admissible failing historical artifact.
function replaceOnce(source,anchor,replacement) {
  assert.equal(source.split(anchor).length,2,'exact diagnostic mutation anchor occurs once');
  return source.replace(anchor,replacement);
}
// Only trial 1 has a retained maximum above the P95 cutoff. Keep all maxima
// intact; deadline failures can independently rotate through all three trials.
for (const [field,value,reason,positions] of [
  ['p95Ms','16.6668','scroll-p95-budget',[0]],
  ['deadlineMisses','Math.floor(Number(trial.joined_rows) / 100) + 1','scroll-deadline-budget',[0,1,2]],
]) for (const index of positions) {
  const original = field === 'p95Ms' ? 'Number(trial.p95_ms)' : 'Number(trial.computed_deadline_misses)';
  const anchor = `${field}: ${original},`;
  const converted = `${field}: index === ${index} ? ${value} : ${original},`;
  const fault = replaceOnce(replaceOnce(production,'m.trials.map((trial) => ({',
    'm.trials.map((trial, index) => ({'),anchor,converted);
  for (const control of ['failed input','ignored verdict','masked input'])
    test(`G06 DIAGNOSTIC TEST ONLY production caller ${field} trial ${index+1} ${control}`,()=>{
      let source = fault;
      if (control === 'ignored verdict') source = replaceOnce(source,
        'if (!judged.accepted) return { reason: judged.reason };','// DIAGNOSTIC TEST ONLY: removed failed-verdict return');
      if (control === 'masked input') source = replaceOnce(source,converted,anchor);
      const library = path.join(scratch,`caller-${field}-${index}-${control.replaceAll(' ','-')}.mjs`);
      fs.writeFileSync(library,resolveLocalImports(source));
      const result = invoke(()=>{},{library});
      if (control === 'failed input') refused(result,reason);
      else {
        if (control === 'ignored verdict') {
          // Still refuses: missing judged.frames reaches the existing census
          // guard. Exact reason, not merely exit/HOLD, detects the regression.
          refused(result,'retained-values-mismatch');
        } else {
          assert.equal(result.status,0,'mask restores authentic passing input');
          assert.deepEqual(result.summary,accepted);
        }
        assert.throws(()=>refused(result,reason),assert.AssertionError,
          'same exact budget-refusal oracle detects caller regression');
      }
    });
}
for (const [label,guard,reason,options] of [
  ['source lookup', /if \(git\(root, \["rev-parse", "--verify", `\$\{m.sourceCommit\}\^\{commit\}`\]\)\.status !== 0\)\s*return \{ reason: "retained-source-mismatch" \};/,
    'retained-source-mismatch',{source:'non-repository'}],
  ['native separation', /if \(requireNative\) process\.exit\(performanceResult\("retained-not-legacy-native"\)\);/,
    'retained-not-legacy-native',{native:true}],
]) test(`G04 ${label} regression control detects removed production guard`,()=>{
  assert.match(production,guard,'exact guard mutation applied');
  const library = path.join(scratch,`mutant-${label.replaceAll(' ','-')}.mjs`);
  fs.writeFileSync(library,resolveLocalImports(production.replace(guard,'')));
  const result = invoke(()=>{},{...options,library});
  assert.equal(result.status,0,'guard removal incorrectly admits authentic measured-only receipt');
  assert.deepEqual(result.summary,accepted);
  assert.throws(()=>refused(result,reason),assert.AssertionError,'same refusal oracle catches regression');
});
test('developer forged authority with consistent attacker digest refuses the fixed pin', () => {
  const result = invoke(()=>{}, {forgedRecord:true});
  assert.equal(result.status,1);
  assert.deepEqual(result.summary,{...common,retained:null,reason:'retained-record-digest',checked:{receipts:1,trials:0,frames:0}});
});
const negatives = [
  ['G02 missing receipt', 'retained-receipt-missing', ()=>{}, {absent:true}],
  ['G02 missing retained record', 'retained-record-missing', ()=>{}, {missingRecord:true}],
  ['G02 missing trial', 'retained-trial-census', r=>r.measurement.trials.pop()],
  ['G02 missing capture identity', 'retained-trace-mismatch', r=>{delete r.measurement.traces['startup.perfetto-trace'];}],
  ['G02 missing approval', 'retained-target-mismatch', r=>{delete r.measurement.device.qualification;}],
  ['G03 invalid JSON', 'retained-json-invalid', ()=>{}, {invalid:true}],
  ['G03 unsupported version', 'retained-schema-unsupported', r=>{r.schemaVersion=2;}],
  ['G03 wrong scalar type', 'retained-values-mismatch', r=>{r.measurement.startup.timeToInitialDisplayMs='374.97701';}],
  ['G03 negative scalar', 'retained-values-mismatch', r=>{r.measurement.startup.timeToInitialDisplayMs=-1;}],
  ['G03 nonfinite serialized null', 'retained-values-mismatch', r=>{r.measurement.startup.timeToInitialDisplayMs=Infinity;}],
  ['G03 unsupported metric', 'retained-startup-semantics', r=>{r.measurement.startup.fullyInteractive='measured';}],
  ['G03 fabricated status', 'retained-schema-unsupported', r=>{r.release='PASS';}],
  ['G04 wrong retained digest', 'retained-record-digest', r=>{r.retainedRecord.sha256='a'.repeat(64);}],
  ['G04 unreachable measured source', 'retained-source-mismatch', r=>{r.measurement.sourceCommit='f'.repeat(40);}],
  ['G04 reachable changed runtime source', 'retained-source-mismatch', r=>{r.measurement.sourceCommit='8ea0ad61c538528c0a41841abe2ab0abc0483d94';}],
  ['G04 wrong measured APK', 'retained-artifact-mismatch', r=>{r.measurement.apkSha256='a'.repeat(64);}],
  ['G04 wrong archive', 'retained-archive-mismatch', r=>{r.measurement.archiveSha256='a'.repeat(64);}],
  ['G04 wrong trace', 'retained-trace-mismatch', r=>{r.measurement.traces['trial1.perfetto-trace'].sha256='a'.repeat(64);}],
  ['G04 wrong official query', 'retained-query-mismatch', r=>{r.measurement.queries['frames.sql'].sha256='a'.repeat(64);}],
  ['G04 stale unsupported bridge', 'candidate-bridge-unsupported', r=>{r.candidateEquivalence.bridge={candidateSource:'f'.repeat(40)};}],
  ['G04 candidate unknown cannot become equivalent', 'candidate-bridge-unsupported', r=>{r.candidateEquivalence.status='EQUIVALENT';}],
  ['G07 ARM emulator substitution', 'retained-target-mismatch', r=>{r.measurement.device.model='FIXT ARM emulator';}],
  ['G07 x86 substitution', 'retained-build-mismatch', r=>{r.measurement.build.abi='x86_64';}],
  ['G07 debug substitution', 'retained-build-mismatch', r=>{r.measurement.build.debuggable=true;}],
  ['G07 unknown optimization', 'retained-build-mismatch', r=>{r.measurement.build.minified=null;}],
  ['G08 empty trial census', 'retained-trial-census', r=>{r.measurement.trials=[];}],
  ['G08 incomplete frame census', 'retained-values-mismatch', r=>{r.measurement.matchedFrames=0;}],
  ['G08 omitted slow frame', 'retained-values-mismatch', r=>{r.measurement.trials[0].joined_rows='1217';}],
  ['G08 aggregate substitution', 'retained-values-mismatch', r=>{r.measurement.trials[0].p95_ms=r.measurement.trials[0].mean_ms;}],
];
for (const [name,reason,mutate,options] of negatives) test(name, () => {
  refused(invoke(mutate,options),reason);
});
// Import inside an owned child: CLI side effects or an absent export cannot end
// the parent test process and fabricate zero-work success.
const trial = {frameCount:10000,matchedFrameCount:10000,missingExpected:0,invalidDurations:0,
  p95Ms:1000/60,maxMs:18.708894,deadlineMisses:100,excludedFrames:0};
const cases = [
  ['G06 inclusive P95 and exact 1 percent',{},true,'accepted'],
  ['G06 maximum above frame budget retained',{maxMs:100},true,'accepted'],
  ['G06 just above exact P95 below rounded 16.667',{p95Ms:16.6668},false,'scroll-p95-budget'],
  ['G06 above one percent',{deadlineMisses:101},false,'scroll-deadline-budget'],
  ['G06 incomplete matched census',{matchedFrameCount:9999},false,'scroll-frame-census'],
  ['G06 omitted slow frame',{excludedFrames:1},false,'scroll-frame-census'],
  ['G03 nonfinite numeric P95',{p95Ms:null},false,'scroll-malformed'],
  ['G03 coerced numeric string',{p95Ms:'16'},false,'scroll-malformed'],
  ['G03 negative miss count',{deadlineMisses:-1},false,'scroll-malformed'],
  ['G08 zero frame count',{frameCount:0},false,'scroll-frame-census'],
  ['developer missing expected frames',{missingExpected:1},false,'scroll-frame-census'],
  ['developer invalid durations',{invalidDurations:1},false,'scroll-frame-census'],
  ['developer fractional count',{matchedFrameCount:9999.5},false,'scroll-malformed'],
  ['developer unsafe integer census',{frameCount:Number.MAX_SAFE_INTEGER+1},false,'scroll-malformed'],
  ['developer invalid exclusion count',{excludedFrames:null},false,'scroll-malformed'],
  ['developer maximum below percentile',{maxMs:1},false,'scroll-malformed'],
  ['developer misses above census',{deadlineMisses:10001},false,'scroll-malformed'],
];
const child = spawnSync(process.execPath, ['--input-type=module','-e', `
  process.argv=[process.execPath];
  const module=await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/gates/lib/check-catalog-performance.mjs')).href)});
  if(typeof module.judgePerfettoTrial!=='function') throw Error('judgePerfettoTrial unsupported');
  const cases=${JSON.stringify(cases)};
  console.log('DECISIONS='+JSON.stringify(cases.map(([,patch])=>module.judgePerfettoTrial({...${JSON.stringify(trial)},...patch}))));
`], {cwd:root,encoding:'utf8',timeout:10000});
const decisionsLine = child.stdout?.split(/\r?\n/).find(line=>line.startsWith('DECISIONS='));
const decisions = decisionsLine ? JSON.parse(decisionsLine.slice(10)) : null;
cases.forEach(([name,,accepted,reason],index)=>test(name,()=>{
  assert.equal(child.error,undefined,'decision child completed');
  assert.equal(child.status,0,'judgePerfettoTrial: supported pure decision export required');
  assert.ok(decisions,'judgePerfettoTrial: positive completed decision census required');
  assert.equal(decisions.length,cases.length);
  assert.deepEqual(decisions[index],{accepted,reason});
}));
// This is the production caller's aggregation seam, after immutable admission.
// Distinct trials keep favorable means while rotating each isolated failure.
const {judgePerfettoTrials} = await import(pathToFileURL(path.join(root,'scripts/gates/lib/check-catalog-performance.mjs')));
const passingTrials = [0,1,2].map(i=>({...trial,frameCount:10000+i,matchedFrameCount:10000+i,
  p95Ms:1+i,deadlineMisses:i}));
test('G06 production aggregation admits three distinct complete trials',()=>{
  assert.equal(typeof judgePerfettoTrials,'function');
  assert.deepEqual(judgePerfettoTrials(passingTrials),{accepted:true,reason:'accepted',frames:30003});
});
const mixedCases = [
  ['P95',{p95Ms:16.6668},'scroll-p95-budget'],
  ['deadline',{deadlineMisses:101},'scroll-deadline-budget'],
  ['matched census',{matchedFrameCount:9999},'scroll-frame-census'],
  ['expected census',{missingExpected:1},'scroll-frame-census'],
  ['invalid durations',{invalidDurations:1},'scroll-frame-census'],
  ['exclusions',{excludedFrames:1},'scroll-frame-census'],
];
for (const [label,patch,reason] of mixedCases) for (let index=0;index<3;index++) {
  test(`G06 production aggregation refuses one ${label} failure at position ${index+1}`,()=>{
    const input = structuredClone(passingTrials);
    Object.assign(input[index],patch);
    assert.deepEqual(judgePerfettoTrials(input),{accepted:false,reason});
    assert.deepEqual(input[index],{...passingTrials[index],...patch},'aggregation does not mutate input');
  });
}
for (const input of [null,{},[],passingTrials.slice(0,2),[...passingTrials,trial]])
  test(`G08 production aggregation refuses incomplete three-trial census ${JSON.stringify(input)}`,()=>
    assert.deepEqual(judgePerfettoTrials(input),{accepted:false,reason:'retained-trial-census'}));
for (const [label,search,replacement] of [
  ['skips final trial','for (const trial of trials) {','for (const trial of trials.slice(0, 2)) {'],
  ['ignores failed verdict','if (!judged.accepted) return judged;','if (false) return judged;'],
]) test(`G06 production aggregation regression control ${label}`,async()=>{
  assert.ok(production.includes(search),'exact production aggregation mutation applied');
  const library = path.join(scratch,`aggregation-${label.replaceAll(' ','-')}.mjs`);
  fs.writeFileSync(library,resolveLocalImports(production.replace(search,replacement)));
  const mutant = await import(pathToFileURL(library));
  const input = structuredClone(passingTrials);
  input[2].p95Ms = 16.6668;
  const result = mutant.judgePerfettoTrials(input);
  assert.equal(result.accepted,true,'mutation incorrectly ignores failing trial');
  assert.throws(()=>assert.deepEqual(result,{accepted:false,reason:'scroll-p95-budget'}),assert.AssertionError);
});
STORY84_CATALOG
node "$REPO_ROOT/scripts/tests/lib/build25-arm-fixtures.mjs" catalog "$tmpdir" \
	|| failures+=("Build 25 ARM Catalog acceptance RED")
if [ "${#failures[@]}" -gt 0 ]; then printf 'FAIL [catalog-performance]: %s\n' "${failures[@]}" >&2; exit 1; fi
echo "PASS [catalog-performance]: receipts=1 selftest-arms=6 flow-shape-arms=3 provenance-arms=3 native-paths=5 reset-arms=4 deferral-release-shape-arms=19 obsolete-assertions=0"
