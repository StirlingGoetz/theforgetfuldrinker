#!/usr/bin/env bash
# Stubbed collector executions only: no device, network, or synthetic native claim.
set -euo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
node - "$REPO_ROOT" <<'EOF'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const root = process.argv[2];
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-receipt-isolation-'));
const originalEnv = {...process.env};
const realNode = process.execPath;
const gitResult = spawnSync('bash', ['-c', 'command -v git'], {encoding:'utf8'});
assert.equal(gitResult.status, 0);
const realGit = gitResult.stdout.trim();
const retainedRel = '_bmad-output/test-artifacts/catalog-performance-story-4-1.json';
const currentRel = '_bmad-output/test-artifacts/catalog-performance-story-4-1-current.json';
const retained = fs.readFileSync(path.join(root, retainedRel));
const put = (name, content, executable=false) => {
  const target = path.join(scratch, name);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.writeFileSync(target, content);
  if (executable) fs.chmodSync(target, 0o755);
};
try {
  for (const rel of ['scripts/e2e/run-catalog-performance-arm.sh', 'scripts/e2e/lib/catalog-native-markers.sh', 'scripts/e2e/lib/device-serial.sh', 'scripts/dev/check-local-project-adb.py']) {
    put(rel, fs.readFileSync(path.join(root,rel)));
  }
  put(retainedRel, retained);
  for (const rel of ['.maestro/catalog-performance.yaml', '.maestro/catalog-performance-scroll.yaml',
    'scripts/e2e/lib/parse-android-framestats.mjs', 'fixture.apk']) put(rel, 'fixture');
  put('bin/git', '#!/usr/bin/env bash\nshift 2\nexec "$TEST_REAL_GIT" -C "$TEST_REAL_ROOT" "$@"\n', true);
  put('bin/python3', '#!/usr/bin/env bash\nexit 0\n', true);
  put('bin/sleep', '#!/usr/bin/env bash\nexit 0\n', true);
  put('bin/maestro', '#!/usr/bin/env bash\nexit 0\n', true);
  put('bin/adb', `#!/usr/bin/env bash
if [[ "$*" == *"getprop ro.boot.qemu.avd_name"* ]]; then
  [ "$TEST_COLLECTOR_STATUS" = PRECONDITION-MISSING ] || echo Pixel_9_Pro_XL_015
elif [[ "$*" == *"logcat -d"* ]]; then
  printf '%s\\n' CATALOG_PERFORMANCE_NATIVE_READY_1 CATALOG_PERFORMANCE_NATIVE_READY_2 CATALOG_PERFORMANCE_NATIVE_READY_3 CATALOG_PERFORMANCE_NATIVE_END
fi
exit 0
`, true);
  put('bin/node', `#!/usr/bin/env bash
if [[ "$1" == *"parse-android-framestats.mjs" ]]; then
  if [ "$TEST_COLLECTOR_STATUS" = PASS ]; then value=16; else value=20; fi
  printf '{"capturedFrameCount":3,"sourceFrameCount":3,"frameDurationsMs":[%s,%s]}\\n' "$value" "$value"
else
  exec "$TEST_REAL_NODE" "$@"
fi
`, true);
  // Isolate the collector's routing from native qualification: this stub judges
  // only its synthetic test fixture; the real release gate never sees a PASS.
  put('scripts/gates/check-catalog-performance.sh', `#!/usr/bin/env bash
set -euo pipefail
[ "$1" = --require-native ]
[ "$2" = --receipt ]
[ "$3" = "$TEST_SCRATCH/${currentRel}" ]
[ "$4" = "$TEST_SCRATCH" ]
printf '%s\\n' "$@" > "$TEST_SCRATCH/gate-arguments.txt"
"$TEST_REAL_NODE" -e 'const fs=require("node:fs"); process.exit(JSON.parse(fs.readFileSync(process.argv[1])).status === "PASS" ? 0 : 1)' "$3"
`);
  for (const status of ['PASS','FAIL','PRECONDITION-MISSING']) {
    const env = {...originalEnv, PATH:`${scratch}/bin:${originalEnv.PATH}`,
      TEST_REAL_GIT:realGit, TEST_REAL_ROOT:root, TEST_REAL_NODE:realNode,
      TEST_SCRATCH:scratch, TEST_COLLECTOR_STATUS:status, TMPDIR:scratch,
      CATALOG_PERF_APK:path.join(scratch,'fixture.apk')};
    const result = spawnSync('bash', [path.join(scratch,'scripts/e2e/run-catalog-performance-arm.sh')],
      {env, encoding:'utf8', timeout:10000});
    assert.equal(result.error, undefined, `${status} collector timed out: ${result.error}`);
    assert.equal(result.status, status === 'PASS' ? 0 : 1, `${status}: ${result.stderr}`);
    assert.equal(JSON.parse(fs.readFileSync(path.join(scratch,currentRel))).status, status);
    assert.deepEqual(fs.readFileSync(path.join(scratch,retainedRel)), retained,
      `${status} overwrote retained historical evidence`);
    assert.deepEqual(fs.readFileSync(path.join(root,retainedRel)), retained);
    const integrity = spawnSync('bash',[path.join(root,'scripts/gates/check-catalog-performance.sh'),root],
      {env:originalEnv,encoding:'utf8',timeout:10000});
    assert.equal(integrity.status, 0, integrity.stderr);
    assert.match(integrity.stdout,/PASS integrity \/ DEFERRED performance/);
    assert.match(integrity.stdout,/historical diagnostic=FAIL/);
  }
  assert.match(fs.readFileSync(path.join(scratch,'gate-arguments.txt'),'utf8'), /--require-native\n--receipt\n/);
  console.log('PASS [catalog-receipt-isolation]: collector-outcomes=3 immutable-receipt-checks=6 development-integrity-checks=3 explicit-native-routing=1 device-calls=0');
} finally {
  fs.rmSync(scratch, {recursive:true,force:true});
}
EOF
