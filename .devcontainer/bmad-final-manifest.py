#!/usr/bin/env python3
"""Bind only the eight reviewed adapter outputs to their final manifest hashes."""
import csv
import hashlib
import io
import os
from pathlib import Path
import sys
import tempfile

if len(sys.argv) not in (2, 3) or (len(sys.argv) == 3 and sys.argv[2] != "--verify"):
    raise SystemExit("usage: bmad-final-manifest.py PROJECT_ROOT [--verify]")
root = Path(sys.argv[1]).resolve()
bmad = root / "_bmad"
manifest = bmad / "_config/files-manifest.csv"
metadata = {"config.toml": ["toml", "config", "config.toml"], "_config/manifest.yaml": ["yaml", "manifest", "_config"]}
metadata.update({f"{name}/config.yaml": ["yaml", "config", name] for name in ("core", "bmm", "tea", "bmb", "cis", "infra")})
expected = set(metadata)

def safe_file(path):
    if not path.is_file() or path.is_symlink() or not path.resolve().is_relative_to(bmad):
        raise SystemExit("Unsafe adapter output: " + str(path))
    parent = path.parent
    while parent != root:
        if parent.is_symlink():
            raise SystemExit("Symlinked adapter output parent")
        parent = parent.parent

safe_file(manifest)
source = manifest.read_bytes().decode("utf-8")
lines = source.splitlines(keepends=True)
rows = list(csv.reader(lines, strict=True))
if not rows or rows[0] != ["type", "name", "module", "path", "hash"] or len(rows) != len(lines):
    raise SystemExit("Unsupported files-manifest schema or multiline row")
seen = set()
changed = False
for index, row in enumerate(rows[1:], 1):
    if len(row) != 5:
        raise SystemExit("Malformed files-manifest row")
    relative = row[3]
    if relative not in expected:
        continue
    if row[:3] != metadata[relative]:
        raise SystemExit("Unexpected adapter metadata: " + relative)
    if relative in seen:
        raise SystemExit("Duplicate adapter output row: " + relative)
    seen.add(relative)
    target = bmad / relative
    safe_file(target)
    digest = hashlib.sha256(target.read_bytes()).hexdigest()
    if row[4] != digest:
        if "--verify" in sys.argv[2:]:
            raise SystemExit("Final adapter hash differs: " + relative)
        row[4] = digest
        rendered = io.StringIO()
        ending = "\r\n" if lines[index].endswith("\r\n") else "\n"
        csv.writer(rendered, quoting=csv.QUOTE_ALL, lineterminator=ending).writerow(row)
        lines[index] = rendered.getvalue()
        changed = True
if seen != expected:
    raise SystemExit("Missing adapter output rows: " + ",".join(sorted(expected - seen)))
if changed:
    fd, temporary = tempfile.mkstemp(prefix=".bmad-final-manifest-", dir=manifest.parent)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write("".join(lines).encode("utf-8"))
            os.fchmod(handle.fileno(), manifest.stat().st_mode & 0o777)
        os.replace(temporary, manifest)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
