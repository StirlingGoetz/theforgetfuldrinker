#!/usr/bin/env python3
"""Apply approved exact-byte BMAD security derivation, without running helpers."""
import hashlib
import json
import os
import tempfile
from pathlib import Path
import sys

OLD = "f81b28fe590f607b95c7218a7cdd6fb6eb91d3a76b9671acf54bcaf36fd4e6ca"
NEW = "040b25dd1841733ca3331fcac03dd959ae4b284303a6f7b76afec7741dc4b72f"
BEFORE = '    path = (csv_dir / row["detail"]).resolve()\n'
AFTER = '''    # Catalogs and JSON overlays are data, not authority to read arbitrary
    # local files. Resolve symlinks before checking the catalog boundary.
    detail = Path(row["detail"])
    try:
        root = csv_dir.resolve()
        path = (root / detail).resolve()
        if detail.is_absolute() or not path.is_relative_to(root):
            print("# detail file rejected: outside the technique catalog directory", file=sys.stderr)
            return None
    except (OSError, RuntimeError, ValueError):
        print("# detail file rejected: invalid path", file=sys.stderr)
        return None
'''
runtime = Path(sys.argv[1]).resolve()
generated = "--skills" in sys.argv[2:]
if not generated and json.loads((runtime / "package.json").read_text()).get("version") != "6.12.4":
    raise SystemExit("Unreviewed BMAD runtime version")
path = runtime / ("bmad-brainstorming/scripts/brain.py" if generated else "src/core-skills/bmad-brainstorming/scripts/brain.py")
if path.is_symlink():
    raise SystemExit("Refusing symlinked brain.py")
source = path.read_bytes()
digest = hashlib.sha256(source).hexdigest()
if "--verify" in sys.argv[2:]:
    if digest != NEW or any(runtime.rglob("*.pyc")):
        raise SystemExit("BMAD runtime security derivation missing")
    raise SystemExit(0)
if digest == OLD:
    patched = source.decode().replace(BEFORE, AFTER).encode()
    if hashlib.sha256(patched).hexdigest() != NEW:
        raise SystemExit("Security patch hash mismatch")
    fd, temporary = tempfile.mkstemp(prefix=".brain-security-", dir=path.parent)
    try:
        with os.fdopen(fd, "wb") as handle:
            handle.write(patched)
            os.fchmod(handle.fileno(), path.stat().st_mode & 0o777)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
elif digest != NEW:
    raise SystemExit("Unreviewed brain.py source")
# Published Python bytecode is derived, opaque cache data; never activate it.
for cache in runtime.rglob("*.pyc"):
    if cache.is_symlink():
        raise SystemExit("Refusing symlinked bytecode")
    cache.unlink()
for directory in sorted(runtime.rglob("__pycache__"), reverse=True):
    if directory.is_dir() and not any(directory.iterdir()):
        directory.rmdir()
