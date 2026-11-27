#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "${ROOT}"
fail() { printf 'FAIL [T3 devcontainer]: %s\n' "$*" >&2; exit 1; }

for file in \
  .dockerignore \
  .devcontainer/t3-server.sh .devcontainer/post-start.sh \
  .devcontainer/tools/t3-native-packaging-0.1.11.json \
  .devcontainer/verify-host-t3-boundary.ps1 .devcontainer/install-host-t3-firewall.ps1 \
  scripts/tests/test-t3-manager.sh docs/agent-instructions/security.md; do
  [[ -f "${file}" ]] || fail "missing ${file}"
done
bash -n .devcontainer/t3-server.sh .devcontainer/post-start.sh

node <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
let checked=0;
const fail = (m) => { console.error(`FAIL [T3 devcontainer]: ${m}`); process.exit(1); };
const dc = JSON.parse(fs.readFileSync('.devcontainer/devcontainer.json', 'utf8'));
const dockerIgnore = fs.readFileSync('.dockerignore', 'utf8').trim();
const reviewBytes = fs.readFileSync('.devcontainer/tools/t3-native-packaging-0.1.11.json');
const review = JSON.parse(reviewBytes);
const docker = fs.readFileSync('.devcontainer/Dockerfile', 'utf8');
const post = fs.readFileSync('.devcontainer/post-create.sh', 'utf8');
const manager = fs.readFileSync('.devcontainer/t3-server.sh', 'utf8');
const rootPolicy = fs.readFileSync('pnpm-workspace.yaml', 'utf8');

if (dc.build?.args?.T3_VERSION !== '0.1.11') fail('T3 build arg mismatch');
checked++;
if (dc.build?.context !== '..' || dc.build?.dockerfile !== 'Dockerfile') fail('Dev Containers build path contract drifted');
checked++;
const configDir = '.devcontainer';
if (path.posix.normalize(path.posix.join(configDir, dc.build.context)) !== '.') fail('Dev Containers context must resolve to the repository root');
checked++;
if (path.posix.normalize(path.posix.join(configDir, dc.build.dockerfile)) !== '.devcontainer/Dockerfile') fail('Dev Containers Dockerfile must resolve exactly once beneath .devcontainer');
checked++;
if (dockerIgnore !== '**\n!.devcontainer/\n!.devcontainer/**\n.devcontainer/tools/node_modules/') fail('Docker build context allowlist drifted');
checked++;
if (!/^ARG T3_VERSION=0\.1\.11$/m.test(docker)) fail('Dockerfile T3 pin mismatch');
checked++;
if (!/EXPECTED_T3_VERSION="0\.1\.11"/.test(post)) fail('post-create T3 pin mismatch');
checked++;
if (!dc.mounts?.includes('source=forgetfuldrinker-t3-state,target=/home/node/.t3,type=volume')) fail('T3 state mount mismatch');
checked++;
if (!dc.runArgs?.includes('0.0.0.0:3775:3773/tcp')) fail('T3 host publication mismatch');
checked++;
if ((dc.forwardPorts ?? []).map(String).includes('3773')) fail('T3 must not be a VS Code forwarded port');
checked++;
if (dc.portsAttributes?.['3773']?.onAutoForward !== 'ignore') fail('T3 auto-forward must be ignored');
checked++;
if (dc.postStartCommand !== 'bash .devcontainer/post-start.sh') fail('post-start command mismatch');
checked++;
if (!/^minimumReleaseAge: 10080$/m.test(rootPolicy)) fail('root seven-day baseline changed');
checked++;

const expectedArgs = ['start','/workspace','--mode','web','--host','0.0.0.0','--port','3773','--base-dir','/home/node/.t3','--no-browser','--auto-bootstrap-project-from-cwd'];
for (const arg of expectedArgs) if (!manager.includes(`"${arg}"`)) fail(`manager argument missing: ${arg}`);
checked++;
for (const invariant of ['executable_matches','cmdline_matches','process_environment_matches','process_start_time','process_is_group_leader','listener_belongs_to_group','port_is_open','leaving it untouched','T3CODE_TELEMETRY_ENABLED=false','STOP_FENCE_FILE','write_stop_fence','owner recovery is required']) {
checked++;
  if (!manager.includes(invariant)) fail(`manager safety invariant missing: ${invariant}`);
}

if (crypto.createHash('sha256').update(reviewBytes).digest('hex') !== '40b9d73fd37087f36326cc8a10318c0177eadf5568f1f5c3d206bf31f8aaab6b') fail('reviewed native record changed');
checked++;
for (const fragment of ['spec["size"]', 'spec["digest"]', 'spec["regularFileCount"]', 'spec["expandedBytes"]', 'spec["roots"]', 'm.isfile() or m.isdir()', '".." not in', 'filter="data"', 'T3CODE_CLOUDFLARED_PATH=/dev/null', 'chmod -R a-w /opt/t3']) if (!docker.includes(fragment)) fail(`native installer contract absent: ${fragment}`);
checked++;
if (docker.includes('/opt/devcontainer-tools') || docker.includes('minimumReleaseAgeExclude') || docker.includes('npm install') && docker.includes('t3@')) fail('obsolete T3 npm installation remains');
checked++;
if (!post.includes('/opt/t3/0.1.11/t3 --version') || post.includes('node /opt/devcontainer-tools')) fail('post-create must verify native executable');
checked++;
if (!manager.includes('readonly T3_BIN="/opt/t3/0.1.11/t3"') || manager.includes('T3_ENTRYPOINT') || manager.includes('NODE_BIN')) fail('manager must execute native binary directly');
checked++;
if (!manager.includes('T3CODE_CLOUDFLARED_PATH=*) return 1')) fail('manager must reject hostile relay process environment');
checked++;
for (const file of ['package.json','pnpm-lock.yaml','pnpm-workspace.yaml']) if (fs.existsSync(`.devcontainer/tools/${file}`)) fail('obsolete isolated T3 closure remains');
checked++;
if (dc.initializeCommand !== 'pwsh.exe -NoProfile -ExecutionPolicy Bypass -File .devcontainer/verify-host-t3-boundary.ps1') fail('host boundary preflight missing');
checked++;
if (!fs.existsSync('.devcontainer/verify-host-t3-boundary.ps1')) fail('host boundary verifier missing');
checked++;

console.log(`PASS [T3 native packaging]: checked=${checked}`);
NODE

# Replay the exact image extraction program against isolated adversarial archives.
python3 - <<'PY'
import hashlib, io, json, pathlib, re, subprocess, sys, tarfile, tempfile
program = re.search(r"python3 -c '([^']+)'", pathlib.Path('.devcontainer/Dockerfile').read_text().split('# Complete native T3',1)[1]).group(1)
checked = 0
with tempfile.TemporaryDirectory(prefix='t3-native-archive-test-') as temporary:
    prefix = 't3-0.1.11-linux-x64'
    for case in ['valid','digest','size','traversal','absolute','symlink','hardlink','special','duplicate','root','count','expanded','resources','binary']:
        root = pathlib.Path(temporary)/case
        root.mkdir()
        archive = root/'t3.tar.gz'
        files = {'t3': b'native-fixture', 'client/index.html': b'client', 'lib/fixture': b'lib', 'resource-monitor/worker.js': b'monitor', 'node_modules/package.json': b'{}'}
        if case == 'resources': files.pop('client/index.html')
        names = []
        with tarfile.open(archive,'w:gz') as tar:
            for relative, data in files.items():
                name = prefix+'/'+relative
                if case == 'root': name = name.replace(prefix,'foreign-root',1)
                member = tarfile.TarInfo(name); member.size=len(data); member.mode=0o755 if relative=='t3' else 0o644
                tar.addfile(member,io.BytesIO(data)); names.append((name,len(data)))
            if case in ['traversal','absolute','symlink','hardlink','special','duplicate']:
                name = {'traversal': prefix+'/../escaped','absolute': '/escaped','duplicate': prefix+'/t3'}.get(case,prefix+'/unsafe')
                member = tarfile.TarInfo(name)
                if case == 'symlink': member.type=tarfile.SYMTYPE; member.linkname='/escaped'
                if case == 'hardlink': member.type=tarfile.LNKTYPE; member.linkname=prefix+'/t3'
                if case == 'special': member.type=tarfile.FIFOTYPE
                tar.addfile(member)
        spec = {'name': prefix+'.tar.gz','ageEligible': True,'size': archive.stat().st_size,'digest': 'sha256:'+hashlib.sha256(archive.read_bytes()).hexdigest(),'regularFileCount':len(files),'expandedBytes':sum(map(len,files.values())),'roots':['client','lib','node_modules','resource-monitor','t3'],'nativeEntrypoint':{'bytes':len(files['t3']),'sha256':hashlib.sha256(files['t3']).hexdigest()}}
        if case=='digest': spec['digest']='sha256:'+'0'*64
        if case=='size': spec['size']+=1
        if case=='count': spec['regularFileCount']+=1
        if case=='expanded': spec['expandedBytes']+=1
        if case=='binary': spec['nativeEntrypoint']['sha256']='0'*64
        review = root/'review.json'
        review.write_text(json.dumps({'version':'0.1.11','artifacts':[spec]}))
        code=program.replace('/usr/local/share/t3-native-review.json',str(review)).replace('/tmp/t3.tar.gz',str(archive)).replace('/tmp/t3-release',str(root/'release')).replace('/opt/t3',str(root/'installed'))
        result=subprocess.run([sys.executable,'-I','-B','-c',code,'0.1.11','x64'],capture_output=True,text=True)
        if (result.returncode==0)!=(case=='valid'): raise SystemExit(f'archive case {case}: unexpected result {result.returncode}: {result.stderr[-1000:]}')
        if case=='valid' and not all((root/'installed/0.1.11'/file).is_file() for file in files): raise SystemExit('complete bundle resources lost')
        if case!='valid' and (root/'installed').exists(): raise SystemExit(f'failed archive case {case} installed payload')
        checked+=1
print(f'PASS [T3 native archive]: checked={checked} (complete payload plus 13 rejection controls)')
PY

bash scripts/tests/test-t3-manager.sh
printf '%s\n' 'PASS [T3 devcontainer]: complete reviewed native bundle, port/state, relay and process-safety contracts'
