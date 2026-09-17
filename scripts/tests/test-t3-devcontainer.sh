#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${ROOT}"
fail() { printf 'FAIL [T3 devcontainer]: %s\n' "$*" >&2; exit 1; }

for file in \
  .dockerignore \
  .devcontainer/t3-server.sh .devcontainer/post-start.sh \
  .devcontainer/tools/package.json .devcontainer/tools/pnpm-lock.yaml \
  .devcontainer/tools/pnpm-workspace.yaml .devcontainer/verify-devcontainer-tool-pin.js \
  .devcontainer/verify-host-t3-boundary.ps1 .devcontainer/install-host-t3-firewall.ps1 \
  scripts/tests/test-t3-manager.sh docs/agent-instructions/security.md; do
  [[ -f "${file}" ]] || fail "missing ${file}"
done
bash -n .devcontainer/t3-server.sh .devcontainer/post-start.sh

node <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const fail = (m) => { console.error(`FAIL [T3 devcontainer]: ${m}`); process.exit(1); };
const dc = JSON.parse(fs.readFileSync('.devcontainer/devcontainer.json', 'utf8'));
const dockerIgnore = fs.readFileSync('.dockerignore', 'utf8').trim();
const manifest = JSON.parse(fs.readFileSync('.devcontainer/tools/package.json', 'utf8'));
const docker = fs.readFileSync('.devcontainer/Dockerfile', 'utf8');
const post = fs.readFileSync('.devcontainer/post-create.sh', 'utf8');
const manager = fs.readFileSync('.devcontainer/t3-server.sh', 'utf8');
const isolatedPolicy = fs.readFileSync('.devcontainer/tools/pnpm-workspace.yaml', 'utf8');
const rootPolicy = fs.readFileSync('pnpm-workspace.yaml', 'utf8');
const lock = fs.readFileSync('.devcontainer/tools/pnpm-lock.yaml', 'utf8');

if (dc.build?.args?.T3_VERSION !== '0.0.42') fail('T3 build arg mismatch');
if (dc.build?.context !== '..' || dc.build?.dockerfile !== 'Dockerfile') fail('Dev Containers build path contract drifted');
const configDir = '.devcontainer';
if (path.posix.normalize(path.posix.join(configDir, dc.build.context)) !== '.') fail('Dev Containers context must resolve to the repository root');
if (path.posix.normalize(path.posix.join(configDir, dc.build.dockerfile)) !== '.devcontainer/Dockerfile') fail('Dev Containers Dockerfile must resolve exactly once beneath .devcontainer');
if (dockerIgnore !== '**\n!.devcontainer/\n!.devcontainer/**\n.devcontainer/tools/node_modules/') fail('Docker build context allowlist drifted');
if (!/^ARG T3_VERSION=0\.0\.42$/m.test(docker)) fail('Dockerfile T3 pin mismatch');
if (!/EXPECTED_T3_VERSION="0\.0\.42"/.test(post)) fail('post-create T3 pin mismatch');
if (manifest.private !== true || manifest.dependencies?.t3 !== '0.0.42') fail('isolated manifest pin mismatch');
if (Object.keys(manifest.dependencies).length !== 1) fail('isolated manifest has an unexpected direct dependency');
if (!dc.mounts?.includes('source=forgetfuldrinker-t3-state,target=/home/node/.t3,type=volume')) fail('T3 state mount mismatch');
if (!dc.runArgs?.includes('0.0.0.0:3775:3773/tcp')) fail('T3 host publication mismatch');
if ((dc.forwardPorts ?? []).map(String).includes('3773')) fail('T3 must not be a VS Code forwarded port');
if (dc.portsAttributes?.['3773']?.onAutoForward !== 'ignore') fail('T3 auto-forward must be ignored');
if (dc.postStartCommand !== 'bash .devcontainer/post-start.sh') fail('post-start command mismatch');
if (!/^minimumReleaseAge: 10080$/m.test(rootPolicy)) fail('root seven-day baseline changed');
if (!/^minimumReleaseAge: 10080$/m.test(isolatedPolicy)) fail('isolated seven-day baseline missing');
if (/minimumReleaseAgeExclude/.test(isolatedPolicy)) fail('persistent isolated release-age exclusion detected');

const expectedArgs = ['start','/workspace','--mode','web','--host','0.0.0.0','--port','3773','--base-dir','/home/node/.t3','--no-browser','--auto-bootstrap-project-from-cwd'];
for (const arg of expectedArgs) if (!manager.includes(`"${arg}"`)) fail(`manager argument missing: ${arg}`);
for (const invariant of ['executable_matches','cmdline_matches','process_environment_matches','process_start_time','process_is_group_leader','listener_belongs_to_group','port_is_open','leaving it untouched','T3CODE_TELEMETRY_ENABLED=false']) {
  if (!manager.includes(invariant)) fail(`manager safety invariant missing: ${invariant}`);
}

const policy = manifest.forgetfuldrinkerPolicy;
const lockSha256 = crypto.createHash('sha256').update(lock).digest('hex');
if (lockSha256 !== 'fc07f847c8cb13d950916567c06c34b5417280c6c58f900a9981bf41d90bf84f') fail('reviewed isolated lock digest changed');
for (const fragment of ['minimumReleaseAgeExclude:', 't3@%s', '@t3code/t3-linux-x64@%s', '@t3code/t3-darwin-arm64@%s']) if (!docker.includes(fragment)) fail(`temporary release-age exception missing: ${fragment}`);
if (/pnpm --dir \/opt\/devcontainer-tools rebuild/.test(docker)) fail('standalone runtime must not run package rebuilds');
if (dc.initializeCommand !== 'pwsh.exe -NoProfile -ExecutionPolicy Bypass -File .devcontainer/verify-host-t3-boundary.ps1') fail('host boundary preflight missing');
if (!fs.existsSync('.devcontainer/verify-host-t3-boundary.ps1')) fail('host boundary verifier missing');

const packagesBlock = lock.split('\npackages:\n')[1]?.split('\nsnapshots:\n')[0] ?? '';
const packageKeys = [...packagesBlock.matchAll(/^  (?:'([^'\r\n]+)'|([^\s':][^:\r\n]*)):\s*$/gm)].map((m) => m[1] ?? m[2]);
const actual = [...new Set(packageKeys)].sort();
if (actual.length !== 6) fail(`isolated lock expected 6 packages, found ${actual.length}`);
const closureSha256 = crypto.createHash('sha256').update(`${actual.join('\n')}\n`).digest('hex');
if (closureSha256 !== policy.reviewedClosureSha256) fail('isolated closure digest changed');
if (!lock.includes('t3@0.0.42')) fail('T3 tuple absent from isolated lock');
if (!lock.includes('sha512-B/BiAR9qwG+smhUj7b+R8V6rAsmYMyj0Sz50/KbBMmAy2DhFJdj4PpcAVNWabFHyyEksVtAxYuWjxEa01zg/sw==')) fail('T3 integrity absent from isolated lock');
NODE

node .devcontainer/verify-devcontainer-tool-pin.js \
  .devcontainer/tools/package.json .devcontainer/tools/pnpm-lock.yaml \
  .devcontainer/tools/pnpm-workspace.yaml t3@0.0.42 >/dev/null
bash scripts/tests/test-t3-manager.sh
verify_tmp="$(mktemp -d)"
cp .devcontainer/tools/package.json .devcontainer/tools/pnpm-lock.yaml .devcontainer/tools/pnpm-workspace.yaml "${verify_tmp}/"
node - "${verify_tmp}/package.json" <<'NODE'
const fs = require('node:fs');
const file = process.argv[2];
const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
manifest.dependencies.unreviewed = '1.0.0';
fs.writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
NODE
if node .devcontainer/verify-devcontainer-tool-pin.js "${verify_tmp}/package.json" "${verify_tmp}/pnpm-lock.yaml" "${verify_tmp}/pnpm-workspace.yaml" t3@0.0.42 >/dev/null 2>&1; then
  fail 'verifier accepted an extra direct dependency'
fi
cp .devcontainer/tools/package.json "${verify_tmp}/package.json"
printf '\nminimumReleaseAgeExclude:\n  - t3@0.0.42\n' >>"${verify_tmp}/pnpm-workspace.yaml"
if node .devcontainer/verify-devcontainer-tool-pin.js "${verify_tmp}/package.json" "${verify_tmp}/pnpm-lock.yaml" "${verify_tmp}/pnpm-workspace.yaml" t3@0.0.42 >/dev/null 2>&1; then
  fail 'verifier accepted a persistent release-age exclusion'
fi
rm -rf -- "${verify_tmp}"

printf '%s\n' 'PASS [T3 devcontainer]: exact standalone closure, expiring exception, port/state, and process-safety contracts'
