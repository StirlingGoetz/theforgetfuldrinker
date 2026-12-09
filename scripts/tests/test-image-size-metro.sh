#!/usr/bin/env bash
# Ordinary complete images only; never imports the historical malformed lane.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
IMAGE_SIZE_METRO_TMP="$(mktemp -d "${TMPDIR:-/tmp}/image-size-metro.XXXXXXXX")"
export IMAGE_SIZE_METRO_TMP
child_pid=""
cleanup() {
  local status=$?
  trap - EXIT INT TERM HUP
  if [[ -n "$child_pid" ]]; then
    kill -TERM "$child_pid" 2>/dev/null || true
    wait "$child_pid" 2>/dev/null || true
  fi
  if ! rm -rf -- "$IMAGE_SIZE_METRO_TMP" || [[ -e "$IMAGE_SIZE_METRO_TMP" ]]; then
    echo "FAIL [image-size-metro-cleanup] owned scratch remains" >&2
    status=1
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
# No test-worker descendants: teardown can reap the sole owned process first.
node --test --test-isolation=none "$ROOT/scripts/tests/image-size-metro-compatibility.test.cjs" &
child_pid=$!
status=0
wait "$child_pid" || status=$?
child_pid=""
exit "$status"
