#!/usr/bin/env python3
"""Acquire only fixed, reviewed BMAD archives; select inert package-free payloads."""
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import sys
import tarfile
import urllib.request

PINS = {
    "tea": ("bmad-code-org/bmad-method-test-architecture-enterprise", "d99ad29c62697c152e3393351406686d5bcd323c", "cfef2ef0fca9aed3eb238fc21e7342a2ab782d332d1705ae32cb64727f50ec62", "src"),
    "bmb": ("bmad-code-org/bmad-builder", "4a1422274a2acb0fb0ec0511753da6263948f072", "38aad6f761de66638d6aec111d6e3abd6b6a5e661b7b0eb68e200e43efabe06a", "skills"),
    "cis": ("bmad-code-org/bmad-module-creative-intelligence-suite", "97298b22fee1c7e482710d3a8414adb5cfccccd9", "7aa288ffbc637a95bd7d2ed5fc3062bd10644fa473859a70a65c5897afdb081d", "src"),
    "infra": ("matthew-on-git/bmad-module-infrastructure-devops", "33f0795dd47afbab0f5c2673f3f329ee69d62ccc", "2764e9530dc647e2c698d00f7d7bf3dbb58c113d135aed0b949118821a1fb65f", "skills"),
}
EXPECTED_INVENTORY = "a534f767d9818a7b033bd893df598e06eca19b4394822da71fe7b24d6d44682e"

def main():
    destination = Path(sys.argv[1]).resolve()
    destination.mkdir(mode=0o700, parents=True, exist_ok=True)
    if any(destination.iterdir()):
        raise SystemExit("Payload destination must be empty")
    inventory = {}
    for code, (repo, sha, digest, subtree) in PINS.items():
        request = urllib.request.Request(f"https://codeload.github.com/{repo}/tar.gz/{sha}", headers={"User-Agent": "reviewed-bmad-bootstrap"})
        with urllib.request.urlopen(request, timeout=90) as response:
            if not response.url.startswith("https://codeload.github.com/"):
                raise ValueError("Unapproved archive redirect")
            archive = response.read(32 * 1024 * 1024 + 1)
        if len(archive) > 32 * 1024 * 1024 or hashlib.sha256(archive).hexdigest() != digest:
            raise ValueError(f"Unapproved archive: {code}")
        root = destination / code
        root.mkdir()
        expanded = 0
        members = 0
        with tarfile.open(fileobj=io.BytesIO(archive), mode="r:gz") as tar:
            for member in tar:
                members += 1
                expanded += max(0, member.size)
                if members > 20000 or expanded > 128 * 1024 * 1024 or member.size > 16 * 1024 * 1024:
                    raise ValueError("Archive expansion limit exceeded")
                parts = PurePosixPath(member.name).parts
                if len(parts) < 3 or parts[1] != subtree:
                    continue
                relative = PurePosixPath(*parts[2:])
                if relative.is_absolute() or ".." in relative.parts or member.issym() or member.islnk():
                    raise ValueError("Unsafe archive member")
                if member.isdir():
                    continue
                if not member.isfile():
                    raise ValueError("Unsupported archive member")
                if relative.name in {"package.json", "package-lock.json"} or relative.suffix == ".pyc" or "__pycache__" in relative.parts:
                    continue
                target = root / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                if target.exists():
                    raise ValueError("Duplicate archive member")
                target.write_bytes(tar.extractfile(member).read())
                target.chmod(0o644)
        inventory[code] = {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(root.rglob("*")) if p.is_file()}
    serialized = (json.dumps(inventory, indent=2) + "\n").encode()
    if hashlib.sha256(serialized).hexdigest() != EXPECTED_INVENTORY:
        raise ValueError("Reviewed payload inventory mismatch")
    (destination / "offline-payload-sha256.json").write_bytes(serialized)

if __name__ == "__main__":
    main()
