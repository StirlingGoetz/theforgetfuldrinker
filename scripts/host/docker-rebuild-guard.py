#!/usr/bin/python3
"""Project 015: wait for Docker's existing removal instead of racing VS Code."""

import os
import re
import subprocess
import sys
import time

DOCKER = "/usr/bin/docker"
TIMEOUT = 120.0
POLL_INTERVAL = 0.25
IDENTITY = '{{.Id}} {{index .Config.Labels "devcontainer.workspace"}}'


def missing(result, container_id):
    """Only Docker's exact not-found response establishes completed removal."""
    return result.returncode != 0 and not result.stdout.strip() and bool(
        re.fullmatch(
            r"(?:Error: No such (?:object|container): |"
            r"Error response from daemon: No such container: )"
            + re.escape(container_id),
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
    """Return None for transparent delegation, otherwise the guarded exit code."""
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
        if identity.returncode or identity.stdout.strip() != f"{container_id} 015":
            return None
        result = call(args)
        if result.returncode == 0:
            return emit(result)
        conflict = (
            f"Error response from daemon: removal of container {container_id} "
            "is already in progress"
        )
        if result.stderr.strip() != conflict and not missing(result, container_id):
            return emit(result)
        # Another caller owns deletion. Inspect state instead of subscribing to
        # future events: the destroy event may already have happened.
        while True:
            state = call(inspect)
            if missing(state, container_id):
                print(container_id)
                return 0
            if state.returncode:
                return emit(state)
            if state.stdout.strip() != f"{container_id} 015":
                print("Project 015 removal guard: container identity changed; "
                      "removal was not confirmed.", file=sys.stderr)
                return 1
            remaining = deadline - monotonic()
            if remaining <= 0:
                raise subprocess.TimeoutExpired(docker, timeout)
            sleep(min(interval, remaining))
    except subprocess.TimeoutExpired:
        print(f"Project 015 removal guard: timed out after {timeout:g}s waiting "
              f"for {container_id}. Removal was not confirmed. Inspect Docker "
              "daemon health before retrying; volumes were not removed.",
              file=sys.stderr)
        return 124


def main():
    args = sys.argv[1:]
    result = guarded_remove(args)
    if result is None:
        os.execv(DOCKER, [DOCKER, *args])
    return result


if __name__ == "__main__":
    sys.exit(main())
