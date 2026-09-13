#!/usr/bin/python3
"""Install the labeled-devcontainer WSL guard without modifying Docker or VS Code."""

import argparse
import os
from pathlib import Path
import shutil
import sys
import tempfile

SOURCE = Path(__file__).with_name("docker-rebuild-guard.py")


def install(home, *, check=False, source=SOURCE):
    target = home / ".local/lib/devcontainer-rebuild-guard/docker"
    legacy = home / ".local/lib/project015/docker-rebuild-guard.py"
    launcher = home / ".local/bin/docker"
    if launcher.is_symlink():
        if launcher.readlink() not in (target, legacy):
            raise RuntimeError(f"Refusing foreign Docker launcher: {launcher}")
    elif launcher.exists():
        raise RuntimeError(f"Refusing existing Docker launcher: {launcher}")
    if check:
        if not launcher.is_symlink() or launcher.readlink() != target or not target.is_file():
            raise RuntimeError("Devcontainer Docker guard is not installed")
        if target.read_bytes() != source.read_bytes() or not os.access(target, os.X_OK):
            raise RuntimeError("Installed devcontainer Docker guard is stale or not executable")
        if shutil.which("docker") != str(launcher):
            raise RuntimeError(f"Host PATH must resolve docker to {launcher}")
        return launcher
    target.parent.mkdir(parents=True, exist_ok=True)
    launcher.parent.mkdir(parents=True, exist_ok=True)
    if target.is_symlink():
        raise RuntimeError(f"Refusing symlink at host copy: {target}")
    descriptor, temporary = tempfile.mkstemp(prefix=".guard-", dir=target.parent)
    try:
        with os.fdopen(descriptor, "wb") as output:
            output.write(source.read_bytes())
            os.fchmod(output.fileno(), 0o755)
        os.replace(temporary, target)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)
    if not launcher.is_symlink() or launcher.readlink() != target:
        temporary_launcher = launcher.with_name(".docker-rebuild-guard-link")
        if temporary_launcher.exists() or temporary_launcher.is_symlink():
            temporary_launcher.unlink()
        temporary_launcher.symlink_to(target)
        os.replace(temporary_launcher, launcher)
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
        print(f"Devcontainer Docker guard {'verified' if args.check else 'installed'}: {launcher}")
    except (OSError, RuntimeError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
