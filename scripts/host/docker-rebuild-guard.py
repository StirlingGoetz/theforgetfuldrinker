#!/usr/bin/python3
"""Wait for Docker's existing removal instead of racing VS Code."""

import os
import re
import subprocess
import sys
import time

DOCKER = "/usr/bin/docker"
TIMEOUT = 120.0
POLL_INTERVAL = 0.25
IDENTITY = ('{{.Id}} '
            '{{if index .Config.Labels "devcontainer.workspace"}}'
            '{{index .Config.Labels "devcontainer.workspace"}}{{else}}-{{end}} '
            '{{if index .Config.Labels "devcontainer.rebuild-removal-guard"}}'
            '{{index .Config.Labels "devcontainer.rebuild-removal-guard"}}{{else}}-{{end}} '
            '{{if index .Config.Labels "devcontainer.local_folder"}}true{{else}}false{{end}} '
            '{{if index .Config.Labels "devcontainer.config_file"}}true{{else}}false{{end}}')
PROTECTED_WORKSPACES = frozenset({"010", "014", "015"})


def missing(result, container_id):
    return result.returncode != 0 and not result.stdout.strip() and bool(
        re.fullmatch(
            r"(?:Error: No such (?:object|container): |"
            r"Error response from daemon: No such container: )" + re.escape(container_id),
            result.stderr.strip(),
        )
    )


def emit(result):
    sys.stdout.write(result.stdout)
    sys.stderr.write(result.stderr)
    return result.returncode


def guarded_remove(args, *, docker=DOCKER, timeout=TIMEOUT,
                   interval=POLL_INTERVAL, run=subprocess.run,
                   monotonic=time.monotonic, sleep=time.sleep):
    command = args[1:] if args[:1] == ["container"] else args
    if len(command) != 3 or command[:2] != ["rm", "-f"]:
        return None
    container_id = command[2]
    if not re.fullmatch(r"[0-9a-f]{64}", container_id):
        return None
    deadline = monotonic() + timeout

    def call(arguments):
        remaining = deadline - monotonic()
        if remaining <= 0:
            raise subprocess.TimeoutExpired(docker, timeout)
        return run([docker, *arguments], capture_output=True, text=True,
                   stdin=subprocess.DEVNULL, timeout=remaining)

    inspect = ["container", "inspect", "--format", IDENTITY, container_id]
    try:
        identity = call(inspect)
        parts = identity.stdout.strip().split()
        if (identity.returncode or parts[:1] != [container_id] or len(parts) != 5
                or (parts[1] not in PROTECTED_WORKSPACES and parts[2] != "true"
                    and parts[3:] != ["true", "true"])):
            return None
        expected_identity = identity.stdout.strip()
        result = call(args)
        if result.returncode == 0:
            return emit(result)
        conflict = (f"Error response from daemon: removal of container {container_id} "
                    "is already in progress")
        if result.stderr.strip() != conflict and not missing(result, container_id):
            return emit(result)
        while True:
            state = call(inspect)
            if missing(state, container_id):
                print(container_id)
                return 0
            if state.returncode:
                return emit(state)
            if state.stdout.strip() != expected_identity:
                print("Devcontainer removal guard: container identity changed; "
                      "removal was not confirmed.", file=sys.stderr)
                return 1
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(docker, timeout)
            sleep(min(interval, remaining))
    except subprocess.TimeoutExpired:
        print(f"Devcontainer removal guard: timed out after {timeout:g}s waiting "
              f"for {container_id}. Removal was not confirmed. Inspect Docker "
              "daemon health before retrying; volumes were not removed.", file=sys.stderr)
        return 124


def main():
    args = sys.argv[1:]
    result = guarded_remove(args)
    if result is None:
        os.execv(DOCKER, [DOCKER, *args])
    return result


if __name__ == "__main__":
    sys.exit(main())
