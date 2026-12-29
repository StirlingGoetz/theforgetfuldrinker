#!/usr/bin/env bash
# ATDD — Story 1.5 kickoff scope: supply-chain ratchet finalized.
# (a) No minimumReleaseAgeExclude record is stale (date-only = end-of-day UTC;
# timestamp records compared precisely) AND every exclusion entry carries an
# inline remove-after record (parity: undated exclusions cannot form).
#     Empty-scan vacuity guard — amended 2026-08-18 (Driver ruling on finding F-1
#     of the terminal prune a7c124b): a TERMINAL-EMPTY block (present, parses
#     clean, 0 entries) is the decay plan's documented endpoint ("decays to
#     EMPTY") — rc=0 with a NAMED loud line, distinct from the data-stamp green.
#     The guard stays ARMED RED for the genuine vacuity cases its original
#     purpose covers: block missing/absent, unparseable block body, or
#     absent/unreadable target file. Never green-on-vacuous: a declared decay
#     completing is not vacuity, and the terminal state is named, never forced.
# (b) minimumReleaseAge: 10080 intact; build allowlist minimal (esbuild only);
# 1.4 patch overrides preserved; fixed image-size requester graph and retired
# audit/OSV exceptions stay absent. Registry verification remains a separate gate.
# Hermetic arms (amendment): the same gate_a code the live scan uses runs against
# fixtures — committed, time-independent ones (terminal-empty / block-missing /
# unparseable) plus run-time-generated ones for the date-dependent cases: a
# committed fixed "future" date would ROT into a false stale-red when it lapses
# (the ratchet's own decay hazard), so arms (a)/(b) are generated with computed
# dates at every run. Every arm asserts an exit code AND a positive needle over
# non-empty captured output — no arm may pass by absence of its target; a missing
# fixture is a named RED precondition (never skip-green).
# Local-only test (never CI).
set -euo pipefail
if [ "${CI:-}" = "true" ]; then echo "SKIP [S5 supply-chain ratchet]: local-only harness arm"; exit 0; fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="S5 supply-chain ratchet"
cd "$REPO_ROOT"
WS="pnpm-workspace.yaml"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$WS" ] || fail "$WS missing"

# --- The ratchet engine: stale + parity scan of one workspace file --------------
# Line-based by design: the per-entry "remove after <date|ts>" records live in the
# entries' inline comments, and full-YAML parsing is not this ratchet's contract.
# Emits the report lines stale:/parity:/block: so vacuity is visible; rc=2 stale
# present, rc=0 scan clean, rc=1 unreadable file/engine failure. block: states the
# amendment's discrimination input — present | absent | unparseable:<n>, where a
# stray line is in-block, non-blank, non-comment content the scanner cannot read
# as a list entry. The staleness/parity math is untouched by the amendment; the
# amendment adds the block-state report only.
scan_ws() {
  python3 - "$1" <<'PYEOF'
import datetime, re, sys
ws = sys.argv[1]
now = datetime.datetime.now(datetime.timezone.utc).timestamp()
in_block = False
block_seen = False
items = 0
dated = 0
stray = 0
stale = []
for line in open(ws):
    if line.startswith('minimumReleaseAgeExclude:'):
        in_block = True
        block_seen = True
        continue
    if in_block and line and not line.startswith((' ', '#')):
        in_block = False
    if not in_block:
        continue
    if re.match(r'^\s*-\s+\S', line):
        items += 1
        m = re.search(r'remove after ([0-9]{4}-[0-9]{2}-[0-9]{2}(?:T[0-9]{2}:[0-9]{2}Z)?)', line)
        if not m:
            print(f'UNDATED:{line.strip()}', file=sys.stderr)
            continue
        dated += 1
        d = m.group(1)
        if 'T' in d:
            t = datetime.datetime.strptime(d, '%Y-%m-%dT%H:%MZ').replace(tzinfo=datetime.timezone.utc).timestamp()
        else:
            t = datetime.datetime.strptime(d, '%Y-%m-%d').replace(tzinfo=datetime.timezone.utc).timestamp() + 86399
        if t <= now:
            stale.append(d)
    elif line.strip() and not line.lstrip().startswith('#'):
        stray += 1
        print(f'STRAY:{line.strip()[:60]}', file=sys.stderr)
print(f'stale:{" ".join(sorted(set(stale)))}' if stale else 'stale:none')
print(f'parity:{items}:{dated}')
if not block_seen:
    print('block:absent')
elif stray:
    print(f'block:unparseable:{stray}')
else:
    print('block:present')
sys.exit(2 if stale else 0)
PYEOF
}

# --- Section (a) gate for one workspace file (live or fixture) -------------------
# GREEN rc=0: no stale records, parity holds, and the block is either stamped
# non-empty or TERMINAL-EMPTY (the decay plan's documented endpoint → named loud
# line). The scanner's report lines are echoed on green so every green is
# vacuity-visible (no-false-green convention: counters on reporters).
# RED rc=1 (each named; the caller exits): engine failure (absent/unreadable
# target file — as before); stale present; parity report missing; parity mismatch
# (undated exclusions); block missing/absent; block unparseable; block-state
# report missing. The terminal-empty green and every vacuity RED below is the
# amendment; the stale/parity reds and their messages are today's, unchanged.
RATCHET_STATE=""
gate_a() {
  local ws="$1" out rc=0 par st items dated block
  # Capture the engine's REAL exit status: `if ! out=$(cmd)` would negate it
  # ($? inside the branch is 0 whenever the branch is taken), collapsing the
  # stale (rc=2) and engine-failure (rc=1) reds into one unnamed red. The
  # `|| rc=$?` form suppresses set -e while preserving the status.
  out="$(scan_ws "$ws")" || rc=$?
  if [ "$rc" -ne 0 ]; then
    if [ "$rc" -eq 2 ]; then
      echo "FAIL [$TEST_NAME]: stale-dated minimumReleaseAgeExclude entries: $(printf '%s' "$out" | head -2)" >&2
    else
      echo "FAIL [$TEST_NAME]: ratchet stale-scan engine failed (rc=$rc): $(printf '%s' "$out")" >&2
    fi
    return 1
  fi
  par=$(printf '%s' "$out" | grep '^parity:' | cut -d: -f2,3) || true
  st=$(printf '%s' "$out" | grep '^stale:' || true)
  block=$(printf '%s' "$out" | grep '^block:' || true)
  [ "$st" = "stale:none" ] || { echo "FAIL [$TEST_NAME]: stale-dated exclusions present: $st" >&2; return 1; }
  [ -n "$par" ] || { echo "FAIL [$TEST_NAME]: ratchet parity report missing (scanner took an early exit)" >&2; return 1; }
  items=${par%%:*}; dated=${par##*:}
  [ "$items" = "$dated" ] || { echo "FAIL [$TEST_NAME]: exclusion entries without inline remove-after records: $dated dated of $items total" >&2; return 1; }
  if [ "$items" -gt 0 ]; then
    RATCHET_STATE="stamped"
    printf '%s\n' "$out"
    return 0
  fi
  # items = 0 — the amended empty-scan vacuity guard: the old single fail here
  # ("no exclusion entries parsed — empty-scan green is invalid") conflated a
  # legitimately terminal-empty block with the true vacuity cases. The Driver
  # ruling (2026-08-18, F-1) separates them:
  case "$block" in
    'block:present')
      # TERMINAL-EMPTY: block present, parses clean, 0 entries — the documented
      # endpoint of the decay plan ("decays to EMPTY by 2026-08-17"). The ratchet
      # is IDLE: no entries left to stamp-check; the cooling period governs.
      RATCHET_STATE="terminal-empty"
      printf '%s\n' "$out"
      echo "minimumReleaseAgeExclude: terminal-empty (decay complete) — ratchet idle"
      return 0
      ;;
    'block:absent')
      echo "FAIL [$TEST_NAME]: minimumReleaseAgeExclude block missing/absent — empty-scan green is invalid (vacuity: the scan target is not there)" >&2
      return 1
      ;;
    block:unparseable:*)
      echo "FAIL [$TEST_NAME]: minimumReleaseAgeExclude block unparseable — in-block content the scanner cannot read as entries ($(printf '%s' "$out" | grep '^block:')) — empty-scan green is invalid (vacuity)" >&2
      return 1
      ;;
    *)
      echo "FAIL [$TEST_NAME]: ratchet block-state report missing (scanner took an early exit) — empty-scan green is invalid (vacuity)" >&2
      return 1
      ;;
  esac
}

# (a) Stale + parity scan of the live file (engine rc is fatal — a schema
# surprise never goes green). Under set -e, a RED named by gate_a exits 1.
gate_a "$WS"

# (b1) Cooling period intact.
grep -q '^minimumReleaseAge: 10080$' "$WS" || fail "minimumReleaseAge: 10080 altered — cooling period must be final at 7 days"

# (b2) Build allowlist minimal — exactly esbuild:true under allowBuilds.
allowlist=$(awk '/^allowBuilds:/{f=1;next} /^[a-zA-Z]/{f=0} f' "$WS" | grep -E '^  [a-z@]' || true)
[ "$allowlist" = "  esbuild: true" ] || fail "allowBuilds not minimal — expected only 'esbuild: true', got: $(echo "$allowlist" | tr '\n' ' | ')"

# (b3) Preserve live patch overrides. The BMAD 6 CSV requester has been retired.
for ov in '"brace-expansion@>=4.0.0 <5.0.12": 5.0.12' '"js-yaml@>=3.0.0 <3.15.2": 3.15.2' '"js-yaml@>=4.0.0 <4.3.2": 4.3.2' 'uuid@7.0.3: 11.1.1' '"esbuild@>=0.18.0 <0.25.0": 0.28.2'; do
  grep -qF "$ov" "$WS" || fail "supply-chain patch override removed or altered: $ov"
done

# (b4) Both retired ignores stay absent because the exact requester now selects
# upstream-fixed 2.0.3. Parse configuration rather than searching comments. This
# is an offline graph/exception contract, not a fresh registry/advisory result.
gate_b4() {
  node - "$1" "$2" "$3" <<'NODEEOF'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {spawnSync} = require('node:child_process');
const yaml = require('./node_modules/.pnpm/js-yaml@4.3.2/node_modules/js-yaml');
try {
  const policy = yaml.load(fs.readFileSync(process.argv[2], 'utf8'));
  const lock = yaml.load(fs.readFileSync(process.argv[3], 'utf8'));
  const osv = spawnSync('python3', ['-c', 'import json,sys,tomllib; print(json.dumps(tomllib.load(open(sys.argv[1], "rb"))))', process.argv[4]], {encoding: 'utf8'});
  assert.ifError(osv.error);
  assert.equal(osv.status, 0, 'OSV-CONFIG-UNREADABLE');
  for (const section of [policy.overrides, lock.overrides, lock.packages, lock.snapshots]) {
    assert.ok(!Object.keys(section).some(key => /^(bmad-method|csv-parse)@/.test(key)), 'RETIRED-BMAD6-CSV');
  }
  assert.deepEqual(policy.auditConfig ?? {}, {}, 'PNPM-AUDIT-EXCEPTIONS');
  assert.deepEqual(JSON.parse(osv.stdout).IgnoredVulns ?? [], [], 'OSV-EXCEPTIONS');
  assert.equal(policy.overrides['metro@0.84.4>image-size'], '2.0.3', 'FIXED-POLICY-REQUESTER');
  assert.equal(lock.overrides['metro@0.84.4>image-size'], '2.0.3', 'FIXED-LOCK-REQUESTER');
  assert.deepEqual(Object.keys(lock.packages).filter(key => key.startsWith('image-size@')), ['image-size@2.0.3'], 'FIXED-PACKAGE-CENSUS');
  assert.deepEqual(Object.keys(lock.snapshots).filter(key => key.startsWith('image-size@')), ['image-size@2.0.3'], 'FIXED-SNAPSHOT-CENSUS');
  assert.equal(lock.packages['image-size@2.0.3'].resolution.integrity, 'sha512-9BJAtVCBth+76NwqnEfWr3PiRnYhbquk6K/USuQ1GQajz5NgLzO7tNsnoNjHfO7LuftgkBf+CCH6j28hjMbIYQ==', 'FIXED-INTEGRITY');
  const patch = '7a19429d09ec5ad7c4ecfc4e51c46bb6f01bdf51426add950ea6f2fdbfb8d434';
  assert.equal(policy.patchedDependencies['metro@0.84.4'], 'patches/metro-0.84.4.patch', 'FIXED-CALLER-PATCH-PATH');
  assert.equal(lock.patchedDependencies['metro@0.84.4'], patch, 'FIXED-CALLER-PATCH');
  assert.ok(!Object.keys(policy.patchedDependencies ?? {}).some(key => key.startsWith('image-size@')), 'RETIRED-PARSER-PATCH');
  assert.ok(!Object.keys(lock.patchedDependencies ?? {}).some(key => key.startsWith('image-size@')), 'RETIRED-LOCK-PATCH');
  let edges = 0;
  for (const [requester, snapshot] of Object.entries(lock.snapshots)) {
    for (const section of ['dependencies', 'optionalDependencies']) {
      if (!Object.hasOwn(snapshot[section] ?? {}, 'image-size')) continue;
      assert.ok(requester.startsWith(`metro@0.84.4(patch_hash=${patch})`), 'FIXED-REQUESTER-SCOPE');
      assert.equal(snapshot[section]['image-size'], '2.0.3', 'FIXED-REQUESTER-VERSION');
      edges++;
    }
  }
  assert.equal(edges, 1, 'FIXED-REQUESTER-COUNT');
  console.log(`fixed-image-size:2.0.3 requesters:${edges} pnpm-audit-exceptions:0 osv-exceptions:0`);
} catch (error) {
  console.error(`FAIL [S5 fixed image-size]: ${error.message}`);
  process.exitCode = 1;
}
NODEEOF
}
gate_b4 "$WS" pnpm-lock.yaml osv-scanner.toml

# --- Hermetic arms: the amended block-state discrimination ----------------------
# The SAME gate_a code the live scan used, run against fixtures, proves both
# directions of the guard: the terminal state goes green-named, and every genuine
# vacuity stays red. Vacuity visible per arm (exit code + report-line counters in
# the evidence line); a RED arm whose expectation is unmet is a named failure.
FIXROOT="$REPO_ROOT/scripts/tests/fixtures"
arm_fixture() { # <case-dir> <expect-rc> <needle>
  local arm_case="$1" expect_rc="$2" needle="$3" fix out rc
  fix="$FIXROOT/$arm_case/pnpm-workspace.yaml"
  [ -f "$fix" ] || { echo "FAIL [$TEST_NAME]: arm $arm_case — fixture $fix missing (arm cannot run; named precondition, never skip-green)" >&2; return 1; }
  set +e
  out="$(gate_a "$fix" 2>&1)"; rc=$?
  set -e
  [ -n "$out" ] || { echo "FAIL [$TEST_NAME]: arm $arm_case — no captured output at all (vacuous arm: target absent from the evidence)" >&2; return 1; }
  [ "$rc" -eq "$expect_rc" ] || { echo "FAIL [$TEST_NAME]: arm $arm_case — expected rc=$expect_rc, got rc=$rc: $out" >&2; return 1; }
  printf '%s' "$out" | grep -qF -- "$needle" || { echo "FAIL [$TEST_NAME]: arm $arm_case — expected named line '$needle' not in output: $out" >&2; return 1; }
  echo "arm $arm_case: rc=$rc [$(printf '%s' "$out" | grep -E '^(stale|parity|block):' | tr '\n' ' ')] needle OK — $needle"
}

# (a) Normal non-empty list with live stamps → normal green. Generated at run
# time with computed future dates (one date-form, one timestamp-form stamp, both
# forms live) — a committed fixed date would rot into a stale-red later.
ARMTMP="$(mktemp -d)"
cleanup() {
  local status=$?
  trap - EXIT INT TERM HUP
  if ! rm -rf -- "$ARMTMP" || [ -e "$ARMTMP" ]; then
    echo "FAIL [$TEST_NAME]: RATCHET-FIXTURE-CLEANUP" >&2
    status=1
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
LIVE_DATE="$(date -u -d '+30 days' +%Y-%m-%d)"
LIVE_TS="$(date -u -d '+30 days' +%Y-%m-%dT%H:%MZ)"
printf 'minimumReleaseAge: 10080\nminimumReleaseAgeExclude:\n  - fixture-alpha@1.0.0 # remove after %s\n  - fixture-beta@2.0.1 # remove after %s\n' "$LIVE_DATE" "$LIVE_TS" > "$ARMTMP/clean.yaml"
set +e; out="$(gate_a "$ARMTMP/clean.yaml" 2>&1)"; rc=$?; set -e
[ "$rc" -eq 0 ] || fail "arm (a) nonempty-live: expected rc=0, got rc=$rc: $out"
printf '%s' "$out" | grep -q '^parity:2:2$' || fail "arm (a) nonempty-live: expected parity:2:2 (both live entries parsed), got: $out"
printf '%s' "$out" | grep -q '^stale:none$' || fail "arm (a) nonempty-live: expected stale:none, got: $out"
echo "arm (a) nonempty-live: rc=0 parity:2:2 stale:none — normal green (live stamps $LIVE_DATE / $LIVE_TS)"

# (b) List with a lapsed stamp → RED stale (today's behavior preserved).
PAST_DATE="$(date -u -d '-1 days' +%Y-%m-%d)"
printf 'minimumReleaseAge: 10080\nminimumReleaseAgeExclude:\n  - fixture-gamma@3.0.0 # remove after %s\n  - fixture-alpha@1.0.0 # remove after %s\n' "$PAST_DATE" "$LIVE_DATE" > "$ARMTMP/stale.yaml"
set +e; out="$(gate_a "$ARMTMP/stale.yaml" 2>&1)"; rc=$?; set -e
[ "$rc" -eq 1 ] || fail "arm (b) lapsed-stamp: expected rc=1 (RED), got rc=$rc: $out"
printf '%s' "$out" | grep -q 'stale-dated minimumReleaseAgeExclude entries' || fail "arm (b) lapsed-stamp: expected the named stale FAIL, got: $out"
printf '%s' "$out" | grep -qF "$PAST_DATE" || fail "arm (b) lapsed-stamp: expected the lapsed date $PAST_DATE named, got: $out"
echo "arm (b) lapsed-stamp: rc=1 named stale-FAIL — RED preserved (lapsed $PAST_DATE beside live $LIVE_DATE)"

# (c) Terminal-empty block → rc=0 with the named terminal line (the amendment).
arm_fixture ratchet-terminal-empty 0 "terminal-empty (decay complete) — ratchet idle"
# (d) Block missing entirely → RED (the guard's original vacuity purpose, unchanged).
arm_fixture ratchet-block-missing 1 "block missing/absent"
# (e) Unparseable block body → RED: in-block content present with 0 entries parsed
# is vacuity, never terminal-empty. Without the stray check this case would hit
# block:present + items=0 and false-green — it proves the amendment discriminates.
arm_fixture ratchet-unparseable 1 "block unparseable"

# Four benign configuration counterfactuals exercise the same b4 function. No
# parser payloads, installs, registry calls or repository mutations are involved.
node - "$ARMTMP" <<'NODEEOF'
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('./node_modules/.pnpm/js-yaml@4.3.2/node_modules/js-yaml');
for (const mode of ['old-graph', 'requester', 'pnpm-exception', 'osv-exception']) {
  const directory = path.join(process.argv[2], mode);
  fs.mkdirSync(directory);
  const policy = yaml.load(fs.readFileSync('pnpm-workspace.yaml', 'utf8'));
  const lock = yaml.load(fs.readFileSync('pnpm-lock.yaml', 'utf8'));
  let osv = fs.readFileSync('osv-scanner.toml', 'utf8');
  if (mode === 'old-graph') lock.packages['image-size@1.2.1'] = {};
  if (mode === 'requester') lock.snapshots['fictional-requester@1.0.0'] = {dependencies: {'image-size': '2.0.3'}};
  if (mode === 'pnpm-exception') policy.auditConfig = {ignoreCves: ['FIXTURE-EXCEPTION']};
  if (mode === 'osv-exception') osv += '\n[[IgnoredVulns]]\nid = "FIXTURE-EXCEPTION"\n';
  fs.writeFileSync(path.join(directory, 'policy.yaml'), JSON.stringify(policy));
  fs.writeFileSync(path.join(directory, 'lock.yaml'), JSON.stringify(lock));
  fs.writeFileSync(path.join(directory, 'osv.toml'), osv);
}
NODEEOF
for pair in 'old-graph:FIXED-PACKAGE-CENSUS' 'requester:FIXED-REQUESTER-SCOPE' 'pnpm-exception:PNPM-AUDIT-EXCEPTIONS' 'osv-exception:OSV-EXCEPTIONS'; do
  mode="${pair%%:*}"; needle="${pair#*:}"; fixture="$ARMTMP/$mode"
  rc=0
  out="$(gate_b4 "$fixture/policy.yaml" "$fixture/lock.yaml" "$fixture/osv.toml" 2>&1)" || rc=$?
  [ "$rc" -eq 1 ] || fail "b4 arm $mode expected rc=1, got rc=$rc"
  [[ "$out" == *"$needle"* ]] || fail "b4 arm $mode missing named invariant $needle"
  echo "arm b4 $mode: rc=1 invariant:$needle"
done
echo "arms-attempted=10 arms-failed=0 (live fixed graph + five expiry/parity/block fixtures + four graph/exception counterfactuals)"

if [ "$RATCHET_STATE" = "terminal-empty" ]; then
  echo "PASS [$TEST_NAME]: minimumReleaseAgeExclude: terminal-empty (decay complete) — ratchet idle — the decay list is exhausted per its documented plan (\"decays to EMPTY\"); the 7-day cooling period governs every package with no exceptions. (10080 cooling intact; allowlist minimal; overrides preserved; fixed image-size graph; retired ignores absent)"
else
  echo "PASS [$TEST_NAME]: exclusions all dated, none stale; 10080 cooling intact; allowlist minimal; overrides preserved; fixed image-size graph; retired ignores absent"
fi
