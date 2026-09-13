#!/usr/bin/python3
"""Install the Project 015 WSL host guard without modifying Docker or VS Code."""

import argparse
import os
from pathlib import Path
import shutil
import sys
import tempfile

SOURCE = Path(__file__).with_name("docker-rebuild-guard.py")


def install(home, *, check=False, source=SOURCE):
    target = home / ".local/lib/project015/docker-rebuild-guard.py"
    launcher = home / ".local/bin/docker"
    if launcher.is_symlink():
        if launcher.readlink() != target:
            raise RuntimeError(f"Refusing foreign Docker launcher: {launcher}")
    elif launcher.exists():
        raise RuntimeError(f"Refusing existing Docker launcher: {launcher}")
    if check:
        if not launcher.is_symlink() or not target.is_file():
            raise RuntimeError("Project 015 Docker guard is not installed")
        if target.read_bytes() != source.read_bytes() or not os.access(target, os.X_OK):
            raise RuntimeError("Installed Project 015 Docker guard is stale or not executable")
        if shutil.which("docker") != str(launcher):
            raise RuntimeError(f"Host PATH must resolve docker to {launcher}")
        return launcher
    target.parent.mkdir(parents=True, exist_ok=True)
    launcher.parent.mkdir(parents=True, exist_ok=True)
    if target.is_symlink():
        raise RuntimeError(f"Refusing symlink at host copy: {target}")
    # Replace the complete executable atomically; running rebuilds retain their
    # old open copy and future commands see only the complete new version.
    descriptor, temporary = tempfile.mkstemp(prefix=".guard-", dir=target.parent)
    try:
        with os.fdopen(descriptor, "wb") as output:
            output.write(source.read_bytes())
            os.fchmod(output.fileno(), 0o755)
        os.replace(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    if not launcher.is_symlink():
        launcher.symlink_to(target)
    return launcher


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if not Path("/proc/sys/fs/binfmt_misc/WSLInterop").exists():
        parser.error("Run this installer on the WSL host, outside the container")
    if not os.access("/usr/bin/docker", os.X_OK):
        parser.error("The real Docker CLI must be executable at /usr/bin/docker")
    try:
        launcher = install(Path.home(), check=args.check)
        print(f"Project 015 Docker guard {'verified' if args.check else 'installed'}: {launcher}")
    except (OSError, RuntimeError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
