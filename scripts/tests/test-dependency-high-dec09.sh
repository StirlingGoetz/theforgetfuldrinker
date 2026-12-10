#!/usr/bin/env bash
# Called through scripts/dev/lib-filter.sh run_capped. Ordinary fixtures only.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
if [[ ${1:-} == "$ROOT" ]]; then
  shift
fi
DEPENDENCY_HIGH_DEC09_TMP="$(mktemp -d "${TMPDIR:-/tmp}/dependency-high-dec09.XXXXXXXX")"
export DEPENDENCY_HIGH_DEC09_TMP
export IMAGE_SIZE_METRO_TMP="$DEPENDENCY_HIGH_DEC09_TMP"
child_pid=""
cleanup() {
  local status=$?
  trap - EXIT INT TERM HUP
  if [[ -n "$child_pid" ]]; then
    kill -TERM "$child_pid" 2>/dev/null || true
    wait "$child_pid" 2>/dev/null || true
  fi
  if ! rm -rf -- "$DEPENDENCY_HIGH_DEC09_TMP" || [[ -e "$DEPENDENCY_HIGH_DEC09_TMP" ]]; then
    echo "FAIL [dependency-high-dec09-cleanup] owned scratch remains" >&2
    status=1
  else
    echo "CLEANUP dependency-high-dec09: invocation scratch absent"
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
cd "$ROOT"
# Explicit sequential imports: node-forge first; no test worker descendants.
node --test --test-isolation=none --test-reporter=tap "$@" \
  scripts/tests/lib/dependency-high-dec09-suite.mjs &
child_pid=$!
status=0
wait "$child_pid" || status=$?
child_pid=""
exit "$status"
