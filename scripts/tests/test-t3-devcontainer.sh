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
  scripts/tests/test-t3-manager.sh scripts/install-package-age-exception.sh \
  .package-age-exceptions.json docs/agent-instructions/security.md; do
  [[ -f "${file}" ]] || fail "missing ${file}"
done
bash -n .devcontainer/t3-server.sh .devcontainer/post-start.sh scripts/install-package-age-exception.sh

node <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const fail = (m) => { console.error(`FAIL [T3 devcontainer]: ${m}`); process.exit(1); };
const dc = JSON.parse(fs.readFileSync('.devcontainer/devcontainer.json', 'utf8'));
const dockerIgnore = fs.readFileSync('.dockerignore', 'utf8').trim();
const manifest = JSON.parse(fs.readFileSync('.devcontainer/tools/package.json', 'utf8'));
const record = JSON.parse(fs.readFileSync('.package-age-exceptions.json', 'utf8')).exceptions;
const docker = fs.readFileSync('.devcontainer/Dockerfile', 'utf8');
const post = fs.readFileSync('.devcontainer/post-create.sh', 'utf8');
const manager = fs.readFileSync('.devcontainer/t3-server.sh', 'utf8');
const isolatedPolicy = fs.readFileSync('.devcontainer/tools/pnpm-workspace.yaml', 'utf8');
const rootPolicy = fs.readFileSync('pnpm-workspace.yaml', 'utf8');
const lock = fs.readFileSync('.devcontainer/tools/pnpm-lock.yaml', 'utf8');
const guard = fs.readFileSync('scripts/install-package-age-exception.sh', 'utf8');

if (dc.build?.args?.T3_VERSION !== '0.0.36') fail('T3 build arg mismatch');
if (dc.build?.context !== '..' || dc.build?.dockerfile !== 'Dockerfile') fail('Dev Containers build path contract drifted');
const configDir = '.devcontainer';
if (path.posix.normalize(path.posix.join(configDir, dc.build.context)) !== '.') fail('Dev Containers context must resolve to the repository root');
if (path.posix.normalize(path.posix.join(configDir, dc.build.dockerfile)) !== '.devcontainer/Dockerfile') fail('Dev Containers Dockerfile must resolve exactly once beneath .devcontainer');
if (dockerIgnore !== '**\n!.devcontainer/\n!.devcontainer/**\n!.package-age-exceptions.json\n.devcontainer/tools/node_modules/') fail('Docker build context allowlist drifted');
if (!/^ARG T3_VERSION=0\.0\.36$/m.test(docker)) fail('Dockerfile T3 pin mismatch');
if (!/EXPECTED_T3_VERSION="0\.0\.36"/.test(post)) fail('post-create T3 pin mismatch');
if (manifest.private !== true || manifest.dependencies?.t3 !== '0.0.36') fail('isolated manifest pin mismatch');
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

const exceptions = record.filter((x) => x.package === 't3' && x.version === '0.0.36');
if (exceptions.length !== 1) fail('expected one exact T3 exception');
const exception = exceptions[0];
if (exception.authorizationMode !== 'solo-maintainer') fail('authorization mode mismatch');
if (exception.provenance?.status !== 'verified') fail('verified provenance missing');
if (exception.registryIntegrity?.integrity !== 'sha512-q4Pm/6RoD2JmbXCVipS+sypKJ5Iu7jZCShamaInK75/l+sXSZQHa+rN5egZWKGgBz8QQgBMcaNRQvqOAcddjkQ==') fail('reviewed T3 integrity mismatch');
if (!/^https:\/\/github\.com\/StirlingGoetz\/theforgetfuldrinker\/pull\/284#issuecomment-\d+$/.test(exception.soloMaintainerAuthorization?.authorizationReference ?? '')) fail('durable pre-resolution authorization missing');
if (!/^https:\/\/github\.com\/StirlingGoetz\/theforgetfuldrinker\/pull\/284#issuecomment-\d+$/.test(exception.soloMaintainerAuthorization?.lockReview?.reviewReference ?? '')) fail('durable post-resolution lock review missing');
const policy = manifest.forgetfuldrinkerPolicy;
const authorization = exception.soloMaintainerAuthorization;
if (policy.normalEligibilityAt !== exception.expiresAt) fail('manifest eligibility and exception expiry drifted');
if (policy.authorization?.reference !== authorization.authorizationReference || policy.authorization?.authorizedAt !== authorization.authorizedAt) fail('manifest pre-resolution authorization drifted');
if (policy.lockReview?.reference !== authorization.lockReview.reviewReference || policy.lockReview?.reviewedAt !== authorization.lockReview.reviewedAt || policy.lockReview?.conclusion !== authorization.lockReview.conclusion) fail('manifest lock-review authorization drifted');
if (policy.authorization.reference === policy.lockReview.reference) fail('pre-resolution and lock-review references are not distinct');
for (const native of exception.transitiveInstallScripts) {
  const embedded = policy.authorizedNativePackages?.[native.package];
  if (!embedded || embedded.version !== native.version || embedded.authorizationReference !== native.authorizationReference || embedded.authorizedAt !== native.authorizedAt || embedded.expiresAt !== native.expiresAt) fail(`embedded native authorization drifted: ${native.package}`);
}
const lockSha256 = crypto.createHash('sha256').update(lock).digest('hex');
if (lockSha256 !== '9dda23723419f86830120fae55c01a4ec566e12493feb6a9bc38d8b8a93da3fe') fail('reviewed isolated lock digest changed');
if (exception.soloMaintainerAuthorization.lockReview.lockSha256 !== lockSha256) fail('exception lock review digest mismatch');
if (exception.soloMaintainerAuthorization.lockReview.conclusion !== 'approved') fail('lock-review conclusion missing');
if ((exception.soloMaintainerAuthorization.lockReview.evidence ?? '').length < 40) fail('lock-review evidence missing');
if (/\.exceptions\[0\]/.test(guard)) fail('exception guard depends on record ordering');
if (!guard.includes('native_selector=')) fail('native authorization is not selected by package and version');
if (guard.indexOf('node "${VERIFIER}"') < 0 || guard.indexOf('node "${VERIFIER}"') > guard.indexOf('pnpm --dir "${tmp}" rebuild')) fail('lock verification must precede native rebuilds');
if (!guard.includes('EXPECTED_ELIGIBILITY_AT=')) fail('guard does not pin the reviewed eligibility timestamp');
if (!guard.includes('lock_candidate=')) fail('guard does not stage lock replacement atomically');
if (!docker.includes('COPY .package-age-exceptions.json /opt/devcontainer-tools/age-exceptions.json')) fail('Docker build does not consume the authoritative exception record');
if (dc.initializeCommand !== 'pwsh.exe -NoProfile -ExecutionPolicy Bypass -File .devcontainer/verify-host-t3-boundary.ps1') fail('host boundary preflight missing');
if (!fs.existsSync('.devcontainer/verify-host-t3-boundary.ps1')) fail('host boundary verifier missing');

const packagesBlock = lock.split('\npackages:\n')[1]?.split('\nsnapshots:\n')[0] ?? '';
const packageKeys = [...packagesBlock.matchAll(/^  (?:'([^'\r\n]+)'|([^\s':][^:\r\n]*)):\s*$/gm)].map((m) => m[1] ?? m[2]);
const expected = [...exception.transitiveDelta.added].sort();
const actual = [...new Set(packageKeys)].sort();
if (actual.length !== 225) fail(`isolated lock expected 225 packages, found ${actual.length}`);
if (JSON.stringify(actual) !== JSON.stringify(expected)) {
  const missing = expected.filter((x) => !actual.includes(x));
  const extra = actual.filter((x) => !expected.includes(x));
  fail(`isolated closure mismatch; missing=${missing.join(',')} extra=${extra.join(',')}`);
}
if (!lock.includes('t3@0.0.36')) fail('T3 tuple absent from isolated lock');
if (!lock.includes('sha512-q4Pm/6RoD2JmbXCVipS+sypKJ5Iu7jZCShamaInK75/l+sXSZQHa+rN5egZWKGgBz8QQgBMcaNRQvqOAcddjkQ==')) fail('T3 integrity absent from isolated lock');
NODE

node .devcontainer/verify-devcontainer-tool-pin.js \
  .devcontainer/tools/package.json .devcontainer/tools/pnpm-lock.yaml \
  .devcontainer/tools/pnpm-workspace.yaml .package-age-exceptions.json t3@0.0.36 >/dev/null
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
if node .devcontainer/verify-devcontainer-tool-pin.js "${verify_tmp}/package.json" "${verify_tmp}/pnpm-lock.yaml" "${verify_tmp}/pnpm-workspace.yaml" .package-age-exceptions.json t3@0.0.36 >/dev/null 2>&1; then
  fail 'verifier accepted an extra direct dependency'
fi
cp .devcontainer/tools/package.json "${verify_tmp}/package.json"
printf '\nminimumReleaseAgeExclude:\n  - t3@0.0.36\n' >>"${verify_tmp}/pnpm-workspace.yaml"
if node .devcontainer/verify-devcontainer-tool-pin.js "${verify_tmp}/package.json" "${verify_tmp}/pnpm-lock.yaml" "${verify_tmp}/pnpm-workspace.yaml" .package-age-exceptions.json t3@0.0.36 >/dev/null 2>&1; then
  fail 'verifier accepted a persistent release-age exclusion'
fi
rm -rf -- "${verify_tmp}"

bad_output="$(mktemp)"
trap 'rm -f "${bad_output}"' EXIT
if bash scripts/install-package-age-exception.sh t3@latest >"${bad_output}" 2>&1; then fail 'guard accepted a floating version'; fi
grep -qF 'usage: pnpm run deps:install-age-exception -- t3@0.0.36' "${bad_output}" || fail 'guard did not fail at the exact-version boundary'

printf '%s\n' 'PASS [T3 devcontainer]: exact closure, temporary exception, port/state, and process-safety contracts'
