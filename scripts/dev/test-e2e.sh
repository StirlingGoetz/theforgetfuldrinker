#!/usr/bin/env bash
# E2E suite, token-capped. The underlying runners (scripts/e2e/) are already fail-fast:
# hard boot/adb budgets, maestro halts on first failed flow. This wrapper adds the
# output cap: PASS line on green; failing names + diffs + 35-line tail on red.
# Usage: scripts/dev/test-e2e.sh [smoke|android-smoke|arms]   (default: smoke)
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"

SUITE="${1:-smoke}"
PREPARE=()
RUNNER=()
case "$SUITE" in
  smoke)
    PREPARE=(bash "$REPO_ROOT/scripts/dev/connect-project-android.sh")
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" --smoke-only)
    ;;
  android-smoke)            RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh") ;;
  arms|store-native-arms)   RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-store-native-arms.sh") ;;
  *) echo "unknown E2E suite '$SUITE' (expected: smoke|android-smoke|arms)" >&2; exit 2 ;;
esac

run_selected() {
  if [ "$SUITE" = "smoke" ]; then
    if ! command -v python3 >/dev/null 2>&1 || ! python3 - emulator-5554 <<'PY'
import socket
import sys

serial = sys.argv[1]

def receive_exact(channel: socket.socket, size: int) -> bytes:
    chunks = []
    remaining = size
    while remaining:
        chunk = channel.recv(remaining)
        if not chunk:
            raise ConnectionError("ADB server closed the readiness probe")
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)

try:
    with socket.create_connection(("127.0.0.1", 5037), timeout=2) as channel:
        request = b"host:devices-l"
        channel.sendall(f"{len(request):04x}".encode() + request)
        if receive_exact(channel, 4) != b"OKAY":
            raise ConnectionError("ADB server rejected device inventory")
        payload_size = int(receive_exact(channel, 4), 16)
        devices = receive_exact(channel, payload_size).decode("utf-8", "replace")
except (OSError, ValueError, ConnectionError):
    raise SystemExit(1)

if not any(line.split()[:2] == [serial, "device"] for line in devices.splitlines()):
    raise SystemExit(1)
PY
    then
      echo "PRECONDITION-MISSING: local 127.0.0.1:5037 does not forward Maestro to emulator-5554" >&2
      return 1
    fi
  fi
  [ "${#PREPARE[@]}" -eq 0 ] || "${PREPARE[@]}" || return
  "${RUNNER[@]}"
}

run_capped "e2e:$SUITE" -- run_selected
