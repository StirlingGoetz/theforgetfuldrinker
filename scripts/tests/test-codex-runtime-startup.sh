#!/usr/bin/env bash
# Exercise version boundaries and the actual startup entrypoint using private fixtures.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
python3 -I - "$REPO_ROOT" <<'PY'
import os, pathlib, re, subprocess, sys, tempfile
root = pathlib.Path(sys.argv[1])
post = (root / '.devcontainer/post-create.sh').read_text()
match = re.search(r'^codex_runtime_version_compatible\(\) \{\n.*?^\}', post, re.M | re.S)
assert match, 'missing Codex runtime version policy'
function = match.group()
cases = [
    ('codex-cli 0.164.0', '0.164.0', 'false', True),
    ('codex-cli 0.167.0', '0.164.0', 'false', False),
    ('codex-cli 0.164.0', '0.164.0', 'true', True),
    ('codex-cli 0.167.0', '0.164.0', 'true', True),
    ('codex-cli 1.0.0', '0.164.0', 'true', True),
    ('codex-cli 0.163.99', '0.164.0', 'true', False),
    ('codex-cli 0.10.0', '0.9.0', 'true', True),
    ('codex-cli 0.9.0', '0.10.0', 'true', False),
    ('codex-cli 0.167.0-alpha.1', '0.164.0', 'true', False),
    ('codex-cli 0.167.0+build', '0.164.0', 'true', False),
    ('codex-cli 00.167.0', '0.164.0', 'true', False),
    ('codex-cli 0.0167.0', '0.164.0', 'true', False),
    ('codex-cli 0.167.00', '0.164.0', 'true', False),
    ('codex-cli 0.167.0 ', '0.164.0', 'true', False),
    ('codex-cli 0.167.0\nextra', '0.164.0', 'true', False),
    ('', '0.164.0', 'true', False),
]
for actual, baseline, mode, allowed in cases:
    result = subprocess.run(['/usr/bin/bash', '-c', function + '\ncodex_runtime_version_compatible "$1" "$2" "$3"', 'version-case', actual, baseline, mode], capture_output=True, text=True)
    assert (result.returncode == 0) == allowed, (actual, baseline, mode, result.returncode)

with tempfile.TemporaryDirectory(prefix='fd-runtime-startup-') as temporary:
    fixture = pathlib.Path(temporary)
    dc = fixture / '.devcontainer'
    dc.mkdir()
    bindir = fixture / 'bin'
    bindir.mkdir()
    capture = fixture / 'calls'
    (dc / 'post-create.sh').write_text('#!/bin/bash\nprintf "init:%s\\n" "$*" >>"$STARTUP_CAPTURE"\nexit "${INIT_STATUS:-0}"\n')
    (dc / 't3-server.sh').write_text('#!/bin/bash\nprintf "t3:%s\\n" "$*" >>"$STARTUP_CAPTURE"\n')
    # A failed read-only preflight must remain best effort; never invoke live tooling.
    (bindir / 'node').write_text('#!/bin/bash\nexit 17\n')
    for script in [dc / 'post-create.sh', dc / 't3-server.sh', bindir / 'node']:
        script.chmod(0o700)
    entrypoint = dc / 'post-start.sh'
    entrypoint.write_text((root / '.devcontainer/post-start.sh').read_text().replace('/workspace', str(fixture)))
    runs = [
        (['--foreground'], '0', 0, ['init:--runtime-init', 't3:serve']),
        ([], '0', 0, ['t3:start']),
        (['--foreground'], '37', 37, ['init:--runtime-init']),
        (['--unknown'], '0', 2, []),
    ]
    for arguments, init_status, expected_status, expected_calls in runs:
        capture.unlink(missing_ok=True)
        environment = {'PATH': str(bindir) + ':/usr/bin:/bin', 'HOME': temporary,
                       'STARTUP_CAPTURE': str(capture), 'INIT_STATUS': init_status}
        result = subprocess.run(['/usr/bin/bash', str(entrypoint)] + arguments,
                                env=environment, capture_output=True, text=True)
        calls = capture.read_text().splitlines() if capture.exists() else []
        assert result.returncode == expected_status, (arguments, result.returncode, result.stderr)
        assert calls == expected_calls, (arguments, calls, expected_calls)
print('PASS [Codex runtime startup]: 16 version boundaries and 4 entrypoint cases')
print('# tests 20')
print('# pass 20')
print('# fail 0')
PY
