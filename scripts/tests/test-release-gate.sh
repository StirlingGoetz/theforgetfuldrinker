#!/usr/bin/env bash
# ATDD — Story 1.4 AC5: release.yml manual-gate machinery (static proof) +
# plan-tier verification record + EAS channels record.
# Ordering is parse-verifiable: exactly one typed-confirmation input, one gate
# step computing the output, publish-shaped steps gated on that output, and
# SBOM (Syft) + provenance (cosign, keyless/OIDC) steps NOT gated (artifacts
# are produced even in dry-run/reject mode; nothing publishes without confirm).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

FAILURES=()
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || FAILURES+=("workflow definition locations are ambiguous")
F="$WORKFLOW_DIR/release.yml"
DOCS="docs/ci-cd.md"

[ -f "$REPO_ROOT/$F" ] || FAILURES+=("release.yml missing")

req() { # <file> <fixed-string> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qF -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing: $2")
}
req_re() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	grep -qE -- "$2" "$REPO_ROOT/$1" || FAILURES+=("$3: $1 missing pattern: $2")
}
forbid() { # <file> <regex> <label>
	[ -f "$REPO_ROOT/$1" ] || return
	if grep -nE -- "$2" "$REPO_ROOT/$1" >/dev/null; then
		FAILURES+=("$3: $1 forbidden pattern '$2': $(grep -nE -- "$2" "$REPO_ROOT/$1" | head -2 | cut -c1-160)")
	fi
}

if [ -f "$REPO_ROOT/$F" ]; then
	# dispatch-only triggers — release never fires on push/PR
	req "$F" "workflow_dispatch:" "trigger"
	forbid "$F" '^  push:' "trigger no-push"
	forbid "$F" '^  pull_request:' "trigger no-pull_request"

	# typed confirmation input, required
	req_re "$F" 'inputs:' "confirm input"
	req_re "$F" 'confirm:' "confirm input"
	req_re "$F" 'required: true' "confirm required"

	# exact-literal gate step producing a step output
	req_re "$F" 'id: gate' "gate step"
	req_re "$F" 'RELEASE' "typed confirmation literal"
	req_re "$F" 'steps\.gate\.outputs\.ok' "gate output consumed"

	# SBOM via Syft + provenance via cosign (keyless = OIDC), uploaded as artifacts
	req_re "$F" 'sbom-action|syft' "sbom step"
	req_re "$F" 'cosign' "provenance step"
	req_re "$F" 'actions/upload-artifact' "artifact upload"
	req_re "$F" 'id-token: write' "oidc permission"
	# least privilege: no unconsumed permission grants (provenance is a cosign
	# bundle; if a future step uses gh/artifact attestation it must re-declare)
	forbid "$F" 'attestations: write' "no unconsumed attestation permission"
	# expression-injection hardening: input reaches run: only via env (shell compare)
	req "$F" 'CONFIRM: ${{ inputs.confirm }}' "env-indirect confirm"
	forbid "$F" '\[ "\$\{\{ inputs.confirm \}\}" = ' "no raw inputs interpolation in run"
	req "$F" '[ "$CONFIRM" = "RELEASE" ]' "shell-literal compare"
	req "$F" 'bash scripts/gates/check-cold-start-budget.sh "$PWD"' "development evidence check"
	req "$F" 'bash scripts/gates/check-cold-start-budget.sh --release "$PWD"' "ARM release qualification"

	# artifact-producing steps are NOT gated on confirmation; publish-shaped
	# steps ARE — assert by step-block scan (blocks start at '- name:')
	node - "$REPO_ROOT/$F" <<'EOF' || FAILURES+=("release gate ordering: publish-shaped steps ungated or artifact steps gated (step-block scan)")
const fs = require("node:fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const blocks = src.split(/^\s*- name: /m).slice(1).map((b) => "- name: " + b);
// EC-13: every step MUST be named — step entries never collapse into a
// previous block, and no unnamed step escapes classification.
const stepEntries = src.match(/^\s{6}- (name:|uses:|run:)/gm) || [];
const unnamed = stepEntries.filter((e) => !/^\s{6}- name:/.test(e));
let bad = unnamed.length;
for (const b of blocks) {
	const name = b.split("\n")[0].toLowerCase();
	const gated = /if:\s*[^\n]*steps\.gate\.outputs\.ok\s*==\s*'true'/.test(b);
	const isPublish = /publish/.test(name) || /\bid:\s*publish\b/.test(b) || /release-publish-boundary/.test(b) || /\b(?:eas|npm)\s+(?:submit|update|publish)\b|\bgh\s+release\b|\bdocker\s+push\b/i.test(b);
	const isArtifact = /sbom|provenance|attest|upload/.test(name);
	if (isPublish && !gated) bad++;
	if (isArtifact && gated) bad++;
}
process.exit(bad === 0 ? 0 : 1);
EOF

	# Development evidence is checked in dry-run mode. Representative ARM qualification is gated on
	# exact confirmation and must complete before every publish-shaped step.
	node - "$REPO_ROOT/$F" <<'EOF' || FAILURES+=("release qualification ordering: development evidence or ARM qualification is missing/mis-gated, or publishing can precede qualification")
const fs = require("node:fs");
const src = fs.readFileSync(process.argv[2], "utf8");
const blocks = src.split(/^\s*- name: /m).slice(1).map((b) => "- name: " + b);
const manualIndex = blocks.findIndex((b) => /^- name: Manual gate \(typed confirmation\)/m.test(b));
const nodeIndex = blocks.findIndex((b) => /^- name: Set up Node 24/m.test(b));
const developmentIndex = blocks.findIndex((b) => /^- name: Cold-start development evidence integrity/m.test(b));
const qualificationIndex = blocks.findIndex((b) => /^- name: Cold-start representative ARM release qualification/m.test(b));
const development = blocks[developmentIndex] || "";
const qualification = blocks[qualificationIndex] || "";
let bad = manualIndex < 0 || nodeIndex < 0 || developmentIndex < 0 || qualificationIndex < 0;
if (!(manualIndex < qualificationIndex && nodeIndex < developmentIndex && developmentIndex < qualificationIndex)) bad = true;
if (/if:\s*[^\n]*steps\.gate\.outputs\.ok/.test(development)) bad = true;
if (!/if:\s*[^\n]*steps\.gate\.outputs\.ok\s*==\s*'true'/.test(qualification)) bad = true;
if (!/check-cold-start-budget\.sh --release "\$PWD"/.test(qualification)) bad = true;
for (let i = 0; i < blocks.length; i++) {
	if ((/^- name: .*publish/i.test(blocks[i]) || /\bid:\s*publish\b/.test(blocks[i]) || /release-publish-boundary/.test(blocks[i])) && i <= qualificationIndex) bad = true;
}
process.exit(bad ? 1 : 0);
EOF
fi

# plan-tier verification record + EAS channels record (AC5)
req "$DOCS" "plan-tier verification" "plan-tier record"
req "$DOCS" "environment" "environment record"
req "$DOCS" "workflow_dispatch" "compensating control record"
req "$DOCS" "channel" "eas channel record"
req "$DOCS" "runtime-version" "eas runtime-version record"
[ -f "$REPO_ROOT/apps/mobile/eas.json" ] || FAILURES+=("eas.json missing")
if [ -f "$REPO_ROOT/apps/mobile/eas.json" ]; then
	node -e '
const cfg = require(process.argv[1]);
const builds = cfg.build || {};
const missing = Object.entries(builds).filter(([, v]) => !v.channel).map(([k]) => k);
if (Object.keys(builds).length === 0) { console.error("eas.json has no build profiles"); process.exit(1); }
if (missing.length) { console.error("profiles missing channel: " + missing.join(",")); process.exit(1); }
' "$REPO_ROOT/apps/mobile/eas.json" || FAILURES+=("eas.json build profiles must each carry a channel")
fi

# Local Story 8.3 contract: built-ins and installed app links only. In-memory
# controls own no persistent state; process exit also destroys interrupted controls.
# Official EAS schema/job and signed HOST proof remain a separate mandatory lane.
node --no-global-search-paths - "$REPO_ROOT" <<'STORY83_LOCAL' || FAILURES+=("Story 8.3 local beta profile/direct-mobile contract")
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createRequire } = require("node:module");
const { test } = require("node:test");
const app = path.join(process.argv[2], "apps/mobile");
const read = (file) => JSON.parse(fs.readFileSync(path.join(app, file), "utf8"));
const pins = [
	["babel-preset-expo", "57.0.6", "devDependencies"],
	["expo-constants", "57.0.10", "dependencies"],
	["expo-linking", "57.0.5", "dependencies"],
];
const common = {
	corepack: false, pnpm: "11.28.2", node: "24.18.0", distribution: "store",
	developmentClient: false, autoIncrement: false, credentialsSource: "remote",
	environment: "production", channel: "beta",
};
// This checks the reviewed explicit local shape, not official EAS resolution.
function profile(cfg) {
	const beta = cfg.build?.beta;
	assert.ok(beta && typeof beta === "object", "beta: missing profile");
	assert.equal(cfg.cli?.appVersionSource, "local", "cli.appVersionSource");
	for (const [key, expected] of Object.entries(common)) {
		assert.equal(beta[key], expected, `beta.${key}: explicit common value`);
		assert.equal({ ...beta, ...beta.android }[key], expected, `android.${key}: effective value`);
	}
	assert.equal(beta.android?.buildType, "app-bundle", "android.buildType");
	assert.equal(beta.android?.autoIncrement, false, "android.autoIncrement: explicit value");
	for (const [scope, values] of [["beta", beta], ["android", beta.android]]) {
		for (const key of ["extends", "env", "gradleCommand", "prebuildCommand", "config", "applicationArchivePath", "buildArtifactPaths"]) {
			assert.equal(values?.[key], undefined, `${scope}.${key}: unreviewed override`);
		}
	}
}
function direct(manifest, name, version, section, observed) {
	assert.equal(manifest[section]?.[name], version, `${name}: exact ${section} declaration`);
	const other = section === "dependencies" ? "devDependencies" : "dependencies";
	assert.equal(manifest[other]?.[name], undefined, `${name}: wrong-section declaration`);
	assert.equal(observed.version, version, `${name}: installed version`);
	assert.ok(observed.entry.startsWith(`${observed.direct}${path.sep}`), `${name}: app-owned resolution`);
}
const good = { cli: { appVersionSource: "local" }, build: { beta: {
	...common, android: { buildType: "app-bundle", autoIncrement: false },
} } };
test("LOCAL-BETA actual parsed profile", () => profile(read("eas.json")));
test("LOCAL-BETA synthetic reviewed positive", () => profile(good));
test("LOCAL-BETA synthetic matching platform pins positive", () => {
	const cfg = structuredClone(good);
	Object.assign(cfg.build.beta.android, common);
	profile(cfg);
});
// Every negative mutates exactly one property of the independent positive.
const negatives = [
	["missing beta", (c) => { delete c.build.beta; }, /beta: missing/],
	["remote version source", (c) => { c.cli.appVersionSource = "remote"; }, /cli.appVersionSource/],
	["APK", (c) => { c.build.beta.android.buildType = "apk"; }, /android.buildType/],
	["missing Android autoIncrement", (c) => { delete c.build.beta.android.autoIncrement; }, /android.autoIncrement/],
];
for (const [key, value] of Object.entries(common)) {
	const wrong = typeof value === "boolean" ? !value : "unreviewed";
	negatives.push(
		[`missing common ${key}`, (c) => { delete c.build.beta[key]; }, new RegExp(`beta\\.${key}`)],
		[`wrong common ${key}`, (c) => { c.build.beta[key] = wrong; }, new RegExp(`beta\\.${key}`)],
		[`defeating platform ${key}`, (c) => { c.build.beta.android[key] = wrong; }, new RegExp(`android\\.${key}`)],
	);
}
for (const scope of ["beta", "android"]) {
	for (const key of ["extends", "env", "gradleCommand", "prebuildCommand", "config", "applicationArchivePath", "buildArtifactPaths"]) {
		negatives.push([`${scope} ${key} override`, (c) => {
			(scope === "beta" ? c.build.beta : c.build.beta.android)[key] = key === "env" ? { SYNTHETIC: "true" } : "synthetic";
		}, new RegExp(`${scope}\\.${key}`)]);
	}
}
for (const [label, mutate, reason] of negatives) {
	test(`LOCAL-BETA rejects ${label}`, () => {
		const cfg = structuredClone(good);
		mutate(cfg);
		assert.throws(() => profile(cfg), reason);
	});
}
const appRequire = createRequire(path.join(app, "package.json"));
for (const [name, version, section] of pins) {
	test(`LOCAL-DIRECT ${name} actual declaration and installed app link`, () => {
		const directRoot = fs.realpathSync(path.join(app, "node_modules", name));
		direct(read("package.json"), name, version, section, {
			direct: directRoot,
			entry: fs.realpathSync(appRequire.resolve(name)),
			version: JSON.parse(fs.readFileSync(path.join(directRoot, "package.json"), "utf8")).version,
		});
	});
	const fixture = { [section]: { [name]: version } };
	const observed = { direct: "/synthetic/app-package", entry: "/synthetic/app-package/index.js", version };
	test(`LOCAL-DIRECT ${name} synthetic positive`, () => direct(fixture, name, version, section, observed));
	const other = section === "dependencies" ? "devDependencies" : "dependencies";
	for (const [label, mutate, reason] of [
		["missing declaration", (m) => { delete m[section][name]; }, /exact .* declaration/],
		["range declaration", (m) => { m[section][name] = `^${version}`; }, /exact .* declaration/],
		["duplicate wrong section", (m) => { m[other] = { [name]: version }; }, /wrong-section/],
		["wrong installed version", (_, o) => { o.version = "0.0.0"; }, /installed version/],
		["hoisted resolution", (_, o) => { o.entry = "/synthetic/hoist/index.js"; }, /app-owned/],
		["prefix collision", (_, o) => { o.entry = "/synthetic/app-package-other/index.js"; }, /app-owned/],
	]) {
		test(`LOCAL-DIRECT ${name} rejects ${label}`, () => {
			const m = structuredClone(fixture), o = structuredClone(observed);
			mutate(m, o);
			assert.throws(() => direct(m, name, version, section, o), reason);
		});
	}
}
STORY83_LOCAL

# Story 8.4: both independent release gates and the human/machine lineage stay HOLD.
node --input-type=module - "$REPO_ROOT" "$WORKFLOW_DIR" <<'STORY84_LINEAGE' || FAILURES+=("Story 8.4 performance release-lineage acceptance RED")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { test, after } from 'node:test';
const root = process.argv[2];
const requirementPath = 'docs/catalog-performance-release-requirement.json';
const humanPath = 'docs/catalog-performance-release-requirement.md';
const requirement = JSON.parse(fs.readFileSync(path.join(root,requirementPath),'utf8'));
const human = fs.readFileSync(path.join(root,humanPath),'utf8');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(),'story84-lineage-'));
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  try {
    fs.rmSync(scratch,{recursive:true,force:true});
    assert.equal(fs.existsSync(scratch),false,'release-lineage-fixture-cleanup');
  } catch (cause) {
    throw new Error('FAIL [release-lineage-fixture-cleanup]',{cause});
  }
  cleaned = true;
}
after(cleanup);
for (const [signal,code] of [['SIGINT',130],['SIGTERM',143]]) process.once(signal,()=>{
  try { cleanup(); } catch { console.error('FAIL [release-lineage-fixture-cleanup]'); process.exit(1); }
  process.exit(code);
});
function gate(name,fixtureRoot=root) {
  const result = spawnSync('bash',[path.join(root,`scripts/gates/check-${name}.sh`),'--release',fixtureRoot],
    {encoding:'utf8',timeout:10000});
  assert.equal(result.error,undefined,`${name} completed`);
  assert.equal(result.signal,null,`${name} not interrupted`);
  return {status:result.status,text:result.stdout+result.stderr};
}
test('G09 real Catalog release HOLD is an expected refusal, not retained-measurement PASS',()=>{
  const result = gate('catalog-performance');
  assert.equal(result.status,1);
  assert.match(result.text,/RQ-4\.1 is open|release-qualification-unproven/);
  assert.doesNotMatch(result.text,/RELEASE QUALIFIED|release["=: ]+PASS/);
});
test('G09 real startup release HOLD remains independent',()=>{
  const result = gate('cold-start-budget');
  assert.equal(result.status,1);
  assert.match(result.text,/COLD_START_RELEASE_QUALIFICATION=fail/);
  assert.doesNotMatch(result.text,/COLD_START_RELEASE_QUALIFICATION=qualified/);
});
test('G09 RQ machine and human OPEN preserve null qualification',()=>{
  assert.equal(requirement.status,'open');
  assert.equal(requirement.qualificationReceipt,null);
  assert.match(human,/Status: \*\*OPEN — RELEASE BLOCKER\*\*/);
  assert.match(human,/Fully interactive readiness and final release-owner\/candidate reconciliation remain unverified/);
});
test('G09 human scroll threshold agrees with exact machine cutoff without rounding',()=>{
  assert.equal(requirement.budgetMs,1000/60);
  assert.match(human,/P95\s*(?:<=|≤)\s*(?:`?1000\s*\/\s*60`?)/,
    'release lineage must state exact 1000/60, not authorize rounded 16.667');
});
test('G09 contradictory human CLOSED and machine OPEN is named, not masked by release HOLD',()=>{
  const fixture = path.join(scratch,'contradictory');
  fs.mkdirSync(path.join(fixture,'docs'),{recursive:true});
  fs.writeFileSync(path.join(fixture,requirementPath),JSON.stringify(requirement));
  fs.writeFileSync(path.join(fixture,humanPath),human.replace('Status: **OPEN — RELEASE BLOCKER**','Status: **CLOSED**'));
  const result = gate('catalog-performance',fixture);
  assert.equal(result.status,1);
  assert.match(result.text,/release-lineage-mismatch/);
});
const retainedPath = '_bmad-output/test-artifacts/perfetto-performance-20261116.json';
const retainedBytes = fs.readFileSync(path.join(root,retainedPath));
const retained = JSON.parse(retainedBytes);
const receipt = {schemaVersion:1,kind:'retained-perfetto',
  retainedRecord:{path:retainedPath,sha256:createHash('sha256').update(retainedBytes).digest('hex')},
  measurement:{date:retained.date,sourceCommit:retained.measuredSourceCommit,apkSha256:retained.apkSha256,
    archiveSha256:retained.evidence.archiveSha256,traces:retained.evidence.traces,queries:retained.evidence.queries,
    traceProcessorVersion:retained.evidence.traceProcessorVersion,traceProcessorSha256:retained.evidence.traceProcessorSha256,
    method:retained.method,build:retained.build,device:retained.device,workload:retained.workload,
    startup:retained.startup,trials:retained.trials,matchedFrames:retained.matchedFrames},
  candidateEquivalence:{status:'UNKNOWN',bridge:null}};
let sequence = 0;
function retainedGate(mutate,release) {
  const fixture = path.join(scratch,`retained-${++sequence}`);
  fs.mkdirSync(path.join(fixture,'docs'),{recursive:true});
  fs.mkdirSync(path.dirname(path.join(fixture,retainedPath)),{recursive:true});
  const input = {machine:structuredClone(requirement),human};
  mutate(input);
  fs.writeFileSync(path.join(fixture,requirementPath),JSON.stringify(input.machine));
  if (input.human === 'UNREADABLE') fs.mkdirSync(path.join(fixture,humanPath));
  else if (input.human !== null) fs.writeFileSync(path.join(fixture,humanPath),input.human);
  fs.writeFileSync(path.join(fixture,retainedPath),retainedBytes);
  fs.symlinkSync(path.join(root,'.git'),path.join(fixture,'.git'));
  const file = path.join(fixture,'receipt.json');
  fs.writeFileSync(file,JSON.stringify(receipt));
  const env = {...process.env};
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  const result = spawnSync('bash',[path.join(root,'scripts/gates/check-catalog-performance.sh'),
    ...(release ? ['--release'] : []),'--receipt',file,fixture],{cwd:fixture,env,encoding:'utf8',timeout:10000});
  assert.equal(result.error,undefined,'retained lineage CLI completed');
  assert.equal(result.signal,null,'retained lineage CLI not interrupted');
  const lines = result.stdout.split(/\r?\n/).filter(line=>line.startsWith('PERFORMANCE_RESULT='));
  assert.equal(lines.length,1,'exactly one retained lineage result');
  return {status:result.status,summary:JSON.parse(lines[0].slice('PERFORMANCE_RESULT='.length)),text:result.stdout+result.stderr};
}
function humanChange(from,to) {
  return input=>{
    assert.ok(input.human.includes(from),`isolated human mutation exists: ${from}`);
    input.human = input.human.replace(from,to);
  };
}
const summaryPrefix = 'Its single `PERFORMANCE_RESULT` line agrees with human output: ';
const summary = `${summaryPrefix}measured claims accepted, candidate equivalence UNKNOWN, interactive startup UNMEASURED, RQ-4.1 OPEN, release/invitations HOLD.`;
const enforcement = 'P95 and deadline limits apply independently to every trial with complete frame coverage and no exclusions; a cross-trial mean cannot rescue a failure.';
const contradictions = [
  ['missing human tracker',input=>{input.human=null;}],
  ['unreadable human tracker',input=>{input.human='UNREADABLE';}],
  ['human CLOSED',humanChange('Status: **OPEN — RELEASE BLOCKER**','Status: **CLOSED**')],
  ['human duplicate CLOSED heading',humanChange('Status: **OPEN — RELEASE BLOCKER**','Status: **OPEN — RELEASE BLOCKER**\nStatus: **CLOSED**')],
  ['human candidate prose',humanChange('candidate equivalence UNKNOWN','candidate equivalence EQUIVALENT')],
  ['human interactive prose',humanChange('interactive startup UNMEASURED','interactive startup MEASURED')],
  ['human authority prose',humanChange('release/invitations HOLD','release/invitations AUTHORIZED')],
  ['human release prose alone',humanChange('release/invitations HOLD','release AUTHORIZED/invitations HOLD')],
  ['human invitations prose alone',humanChange('release/invitations HOLD','release HOLD/invitations AUTHORIZED')],
  ['human readiness narrative',humanChange('reconciliation remain unverified','reconciliation remain verified')],
  ['human OPEN narrative',humanChange('machine release gate stay OPEN','machine release gate stay CLOSED')],
  ['human duplicate CLOSED narrative',humanChange('machine release gate stay OPEN.',
    'machine release gate stay OPEN. Fully interactive readiness and final release-owner/candidate reconciliation remain verified, so this tracker and its machine release gate stay CLOSED.')],
  ['human construction proof narrative',humanChange('it supplies no interactive timing or benchmark-to-candidate equivalence proof.',
    'it supplies interactive timing and benchmark-to-candidate equivalence proof.')],
  ['human endpoint and candidate availability narrative',humanChange('equivalence remain unavailable, pending HOST.',
    'equivalence is verified and available.')],
  ['human supported bridge narrative',humanChange('bridge is unsupported and refused.','bridge is supported and accepted.')],
  ['human release mode narrative',humanChange('The release mode stays fail-closed','The release mode stays authorized')],
  ['human P95 rounded',humanChange('P95 <= 1000/60 ms','P95 <= 16.667 ms')],
  ['human P95 relaxed',humanChange('P95 <= 1000/60 ms','P95 <= 100 ms')],
  ['human deadline relaxed 10 percent',humanChange('misses <= 1% per trial','misses <= 10% per trial')],
  ['human deadline relaxed 100 percent',humanChange('misses <= 1% per trial','misses <= 100% per trial')],
  ['human averaged trials',humanChange('misses <= 1% per trial','misses <= 1% across all trials')],
  ['human duplicate relaxed thresholds',humanChange('misses <= 1% per trial.',
    'misses <= 1% per trial. The session thresholds were declared before capture: P95 <= 100 ms and completion-deadline misses <= 100% per trial.')],
  ...['\n','\n\n','\r\n\r\n'].flatMap(boundary=>[
    ['identical',summary],
    ['candidate',summary.replace('candidate equivalence UNKNOWN','candidate equivalence EQUIVALENT')],
    ['interactive',summary.replace('interactive startup UNMEASURED','interactive startup MEASURED')],
    ['RQ',summary.replace('RQ-4.1 OPEN','RQ-4.1 CLOSED')],
    ['release',summary.replace('release/invitations HOLD','release AUTHORIZED/invitations HOLD')],
    ['invitations',summary.replace('release/invitations HOLD','release HOLD/invitations AUTHORIZED')],
    ['all statuses',`${summaryPrefix}measured claims accepted, candidate equivalence EQUIVALENT, interactive startup MEASURED, RQ-4.1 CLOSED, release/invitations AUTHORIZED.`],
  ].map(([label,duplicate])=>[`human ${label} duplicate summary boundary=${JSON.stringify(boundary)}`,
    input=>{input.human += `${boundary}${duplicate}${boundary}Following paragraph.\n`;} ])),
  ['human incomplete duplicate summary',input=>{input.human += `\n\n${summaryPrefix}candidate equivalence EQUIVALENT\n\nFollowing paragraph.\n`;}],
  ['human enforcement averaged trials',humanChange(enforcement,enforcement.replace('independently to every trial','to the cross-trial mean'))],
  ['human enforcement partial coverage',humanChange(enforcement,enforcement.replace('complete frame coverage','partial frame coverage'))],
  ['human enforcement exclusions',humanChange(enforcement,enforcement.replace('no exclusions','exclusions'))],
  ['human enforcement mean rescues failure',humanChange(enforcement,enforcement.replace('cannot rescue','can rescue'))],
  ['human missing enforcement',humanChange(enforcement,'')],
  ['human identical duplicate enforcement',input=>{input.human += `\n\n${enforcement}\n\nFollowing paragraph.\n`;}],
  ['human conflicting duplicate enforcement',input=>{input.human += `\n\n${enforcement.replace('no exclusions','exclusions')}\n\nFollowing paragraph.\n`;}],
  ['human paragraph duplicate thresholds',input=>{input.human += '\n\nThe session thresholds were declared before capture: P95 <= 100 ms and completion-deadline misses <= 100% per trial.\n\nFollowing paragraph.\n';}],
  ...[
    ['candidateEquivalence','UNKNOWN','EQUIVALENT'],
    ['interactiveStartup','UNMEASURED','MEASURED'],
    ['rq4_1','OPEN','CLOSED'],
    ['qualificationReceipt','null','accepted.json'],
    ['release','HOLD','AUTHORIZED'],
    ['invitations','HOLD','AUTHORIZED'],
    ['p95MaxMs','1000/60','16.667'],
    ['deadlineMissRatioMax','0.01','0.1'],
    ['aggregation','each-trial','mean'],
    ['frameCensus','complete','partial'],
    ['excludedFrames','0','1'],
  ].map(([key,from,to])=>[`human ${key} declaration`,humanChange(`| ${key} | ${from} |`,`| ${key} | ${to} |`)]),
  ['human missing declaration',humanChange('| invitations | HOLD |\n','')],
  ['human duplicate conflicting declaration',humanChange('| release | HOLD |','| release | HOLD |\n| release | AUTHORIZED |')],
  ...[
    ['candidateEquivalence','EQUIVALENT'],['interactiveStartup','MEASURED'],['release','AUTHORIZED'],
    ['invitations','AUTHORIZED'],['status','done'],['qualificationReceipt','accepted.json'],['budgetMs',16.667],
    ['requiredTrials',2],
  ].map(([key,value])=>[`machine ${key}`,input=>{input.machine[key]=value;}]),
  ...[
    ['p95MaxMs',16.667],['deadlineMissRatioMax',0.1],['aggregation','mean'],
    ['frameCensus','partial'],['excludedFrames',1],
  ].map(([key,value])=>[`machine scroll ${key}`,input=>{
    assert.ok(input.machine.scrollCriteria,'complete machine criteria exist');
    input.machine.scrollCriteria[key]=value;
  }]),
  ['machine absent scroll criteria',input=>{delete input.machine.scrollCriteria;}],
];
for (const release of [false,true]) {
  test(`G09 single canonical summary at paragraph boundary remains valid release=${release}`,()=>{
    const result = retainedGate(humanChange(summary,`\n\n${summary}\n\n`),release);
    assert.equal(result.status,release ? 1 : 0);
    assert.equal(result.summary.reason,release ? 'release-qualification-unproven' : 'retained-measurement-only');
    assert.equal(result.summary.retained.scrollTrials.frames,3651);
  });
  test(`G09 coherent complete retained lineage positive release=${release}`,()=>{
    const result = retainedGate(()=>{},release);
    assert.equal(result.status,release ? 1 : 0);
    assert.equal(result.summary.reason,release ? 'release-qualification-unproven' : 'retained-measurement-only');
    assert.equal(result.summary.retained.scrollTrials.trials,3);
    assert.equal(result.summary.retained.scrollTrials.frames,3651);
  });
  for (const [label,mutate] of contradictions) test(`G09 ${label} refuses retained release=${release}`,()=>{
    const result = retainedGate(mutate,release);
    assert.equal(result.status,1);
    assert.deepEqual(result.summary,{schemaVersion:1,kind:'retained-perfetto',retained:null,
      candidateEquivalence:'UNKNOWN',interactiveStartup:'UNMEASURED',rq4_1:'OPEN',release:'HOLD',invitations:'HOLD',
      reason:'release-lineage-mismatch',checked:{receipts:1,trials:0,frames:0}});
    assert.match(result.text,/VIOLATION: release-lineage-mismatch/);
  });
}
test('G09 dormant workflow requires both gates before every publish step',()=>{
  const flow = fs.readFileSync(path.join(root,process.argv[3],'release.yml'),'utf8');
  const blocks = flow.split(/^\s*- name: /m).slice(1);
  const startup = blocks.findIndex(b=>/check-cold-start-budget\.sh --release/.test(b));
  const catalog = blocks.findIndex(b=>/check-catalog-performance\.sh --release/.test(b));
  const publish = blocks.map((b,i)=>/PUBLISH:|release-publish-boundary|\bid:\s*publish\b/.test(b)?i:-1).filter(i=>i>=0);
  assert.ok(startup>=0 && catalog>=0 && publish.length>0,'positive gate/publish census');
  for (const index of publish) assert.ok(index>startup && index>catalog,'both release gates precede publish');
});
test('G09 E7-A4 retains E2-A1 and E3-A1 pending lineage',()=>{
  const retro = fs.readFileSync(path.join(root,'_bmad-output/initiative-forgetfuldrinker/tickets/epic-protection-never-lose-the-record/epic-protection-never-lose-the-record-retrospective.md'),'utf8');
  assert.match(retro,/\| E7-A4 \|[^\n]*E2-A1\/E3-A1[^\n]*publish stays fail-closed/);
});
STORY84_LINEAGE

summarize "release gate machinery (AC5)"
