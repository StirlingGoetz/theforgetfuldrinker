#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
python3 - "$ROOT" <<'PYTEST'
import csv, hashlib, os, pathlib, subprocess, sys, tempfile
helper=pathlib.Path(sys.argv[1])/".devcontainer/bmad-final-manifest.py"
paths=["config.toml","_config/manifest.yaml"]+[f"{m}/config.yaml" for m in ("core","bmm","tea","bmb","cis","infra")]
with tempfile.TemporaryDirectory(prefix="bmad-final-manifest-") as d:
    root=pathlib.Path(d); bmad=root/"_bmad"; manifest=bmad/"_config/files-manifest.csv"
    for name in paths:
        p=bmad/name; p.parent.mkdir(parents=True,exist_ok=True); p.write_text("safe: value\n")
    metadata={"config.toml":["toml","config","config.toml"],"_config/manifest.yaml":["yaml","manifest","_config"]}
    metadata.update({f"{m}/config.yaml":["yaml","config",m] for m in ("core","bmm","tea","bmb","cis","infra")})
    rows=[metadata[name]+[name,"0"*64] for name in paths]
    rows.append(["md","unrelated","core","unchanged.md","1"*64])
    def write_rows(values):
        with manifest.open("w",newline="") as f:
            w=csv.writer(f);w.writerow(["type","name","module","path","hash"]);w.writerows(values)
    write_rows(rows); stale=manifest.read_bytes()
    run=lambda *args:subprocess.run([sys.executable,str(helper),str(root),*args],capture_output=True)
    assert run("--verify").returncode!=0 and manifest.read_bytes()==stale
    shared=root/"shared.csv";os.link(manifest,shared)
    assert run().returncode==0 and shared.read_bytes()==stale
    good=manifest.read_bytes();assert run("--verify").returncode==0 and run().returncode==0 and manifest.read_bytes()==good
    parsed=list(csv.DictReader(manifest.open()));assert parsed[-1]["hash"]=="1"*64
    for row in parsed[:-1]:assert row["hash"]==hashlib.sha256((bmad/row["path"]).read_bytes()).hexdigest()
    write_rows(rows+[rows[0]]);before=manifest.read_bytes();assert run().returncode!=0 and manifest.read_bytes()==before
    write_rows(rows[1:]);before=manifest.read_bytes();assert run().returncode!=0 and manifest.read_bytes()==before
    write_rows(rows);target=bmad/paths[0];target.unlink();target.symlink_to(shared);before=manifest.read_bytes();assert run().returncode!=0 and manifest.read_bytes()==before
print("# tests 6")
print("# pass 6")
print("# fail 0")
PYTEST
