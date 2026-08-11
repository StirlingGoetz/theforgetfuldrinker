#!/usr/bin/env bash
# P2 guardrail — Story 1.2 AC5: the Turborepo pipeline runs lint/typecheck/test/build with
# explicit task deps and functioning caching (second run replays from cache — FULL TURBO).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
cd "$REPO_ROOT"

for task in lint typecheck test; do
  if ! out="$(pnpm "$task" 2>&1)"; then
    FAILURES+=("turbo run $task failed: $(printf '%s' "$out" | tail -4 | tr '\n' ' ')")
  elif ! printf '%s' "$out" | grep -qE 'Tasks: +[1-9][0-9]* successful'; then
    FAILURES+=("turbo run $task: no successful tasks reported (pipeline not executing)")
  fi
done

# build twice: first pass executes or replays, second pass must be FULL TURBO (cache hits)
if ! out="$(pnpm build 2>&1 | tail -20)"; then
  FAILURES+=("turbo run build failed: $(printf '%s' "$out" | tail -4 | tr '\n' ' ')")
fi
if ! out="$(pnpm build 2>&1 | tail -20)"; then
  FAILURES+=("turbo run build (second pass) failed: $(printf '%s' "$out" | tail -4 | tr '\n' ' ')")
elif ! printf '%s' "$out" | grep -q 'FULL TURBO'; then
  FAILURES+=("turbo build second pass was not fully cached (caching not functioning)")
fi

summarize "turborepo pipeline tasks + caching (AC5)"
