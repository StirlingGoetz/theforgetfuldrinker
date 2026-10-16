#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
python3 - "$ROOT" <<'PYTEST'
import ast, hashlib, json, os, pathlib, subprocess, sys, tempfile
root=pathlib.Path(sys.argv[1])
helper=root/".devcontainer/bmad-security-patch.py"
constants={}
for node in ast.parse(helper.read_text()).body:
    if isinstance(node,ast.Assign) and len(node.targets)==1 and isinstance(node.targets[0],ast.Name) and node.targets[0].id in {"OLD","NEW","BEFORE","AFTER"}:
        constants[node.targets[0].id]=ast.literal_eval(node.value)
installed=(root/".agents/skills/bmad-brainstorming/scripts/brain.py").read_bytes()
assert hashlib.sha256(installed).hexdigest()==constants["NEW"]
original=installed.decode().replace(constants["AFTER"],constants["BEFORE"]).encode()
assert hashlib.sha256(original).hexdigest()==constants["OLD"]
with tempfile.TemporaryDirectory(prefix="bmad-security-regression-") as temporary:
    temp=pathlib.Path(temporary); runtime=temp/"runtime"
    target=runtime/"src/core-skills/bmad-brainstorming/scripts/brain.py"
    target.parent.mkdir(parents=True)
    package=runtime/"package.json";package.write_text('{"version":"6.12.4"}')
    shared=temp/"shared.py";shared.write_bytes(original);os.link(shared,target)
    cache=runtime/"cache.pyc";cache.write_bytes(b"opaque upstream cache")
    run=lambda *args: subprocess.run([sys.executable,str(helper),str(runtime),*args],capture_output=True)
    assert run("--verify").returncode!=0
    assert target.read_bytes()==original and cache.exists()
    assert run().returncode==0
    assert shared.read_bytes()==original and target.stat().st_ino!=shared.stat().st_ino
    assert target.read_bytes()==installed and not cache.exists()
    assert run("--verify").returncode==0 and run().returncode==0
    target.write_bytes(b"unreviewed")
    assert run().returncode!=0 and target.read_bytes()==b"unreviewed"
    package.write_text('{"version":"7.0.0"}')
    assert run().returncode!=0
    generated=temp/"skills"
    generated_file=generated/"bmad-brainstorming/scripts/brain.py"
    generated_file.parent.mkdir(parents=True)
    generated_file.write_bytes(original)
    generated_run=lambda *args: subprocess.run([sys.executable,str(helper),str(generated),"--skills",*args],capture_output=True)
    assert generated_run("--verify").returncode!=0 and generated_file.read_bytes()==original
    assert generated_run().returncode==0 and generated_file.read_bytes()==installed
    assert generated_run("--verify").returncode==0
print("# tests 7")
print("# pass 7")
print("# fail 0")
PYTEST
