#!/usr/bin/env bash
# P2 guardrail — Story 1.2: hygiene gates are non-vacuous, read-only/idempotent, and fast.
#   (a) every gate FAILS on an empty target root (no silent green)
#   (b) running all gates twice leaves the working tree/index untouched and verdicts stable
#   (c) every gate completes within a sane budget (10s each on the real repo;
#       the full-history secret sweep gets 60s because it scans every
#       publishable local branch and measured ~19s/92s CPU at 55 branches)
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
. "$REPO_ROOT/scripts/tests/lib/repository-fingerprint.sh"
cd "$REPO_ROOT"
HEAD_BEFORE="$(git rev-parse HEAD)"
TREE_BEFORE="$(git status --porcelain)"
if ! CONTENT_BEFORE="$(repository_fingerprint)"; then
  FAILURES+=("could not collect repository fingerprint before gate probes")
  summarize "gates hardness"
fi

GATES=("$REPO_ROOT"/scripts/gates/check-*.sh)
EMPTY="$(mktemp -d)"
trap 'rm -rf "$EMPTY"' EXIT

for gate in "${GATES[@]}"; do
  name="$(basename "$gate")"
  budget=10000
  [ "$name" = "check-no-secrets.sh" ] && budget=60000

  # (a) non-vacuity: empty root must fail
  if bash "$gate" "$EMPTY" >/dev/null 2>&1; then
    FAILURES+=("$name: passed vacuously on an empty target root")
  fi

  # (c) runtime budget (real repo) — node for ms timing (portable; no GNU date %N)
  start="$(node -e 'console.log(Date.now())')"
  if ! bash "$gate" "$REPO_ROOT" >/dev/null 2>&1; then
    FAILURES+=("$name: failed on the real repo during hardness run")
  fi
  end="$(node -e 'console.log(Date.now())')"
  if [ $(( end - start )) -gt "$budget" ]; then
    FAILURES+=("$name: exceeded ${budget}ms budget ($(( end - start ))ms)")
  fi

  # (d) relative target-root must behave identically (EC-6 regression)
  if ! (cd "$REPO_ROOT" && bash "$gate" . >/dev/null 2>&1); then
    FAILURES+=("$name: failed when invoked with a relative target root")
  fi
done
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || FAILURES+=("HEAD moved during initial gate probes")
if ! CONTENT_AFTER="$(repository_fingerprint)"; then
  FAILURES+=("could not collect repository fingerprint after initial gate probes")
elif [ "$CONTENT_AFTER" != "$CONTENT_BEFORE" ]; then
  FAILURES+=("repository content or index changed during initial gate probes")
fi

# (b) read-only + idempotent: two full gate passes leave no side effects, same verdicts
run_gates() {
  local verdicts=""
  for gate in "${GATES[@]}"; do
    if bash "$gate" "$REPO_ROOT" >/dev/null 2>&1; then verdicts="$verdicts $(basename "$gate")=PASS"; else verdicts="$verdicts $(basename "$gate")=FAIL"; fi
  done
  echo "$verdicts"
}
V1="$(run_gates)"
V2="$(run_gates)"
[ "$V1" = "$V2" ] || FAILURES+=("non-identical gate verdicts across two runs: [$V1] vs [$V2]")
printf '%s' "$V1" | grep -q 'FAIL' && FAILURES+=("a gate FAILED on the real repo:$V1")
[ "$(git status --porcelain)" = "$TREE_BEFORE" ] || FAILURES+=("working tree/index polluted by gate runs")
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || FAILURES+=("HEAD moved during gate runs")
if ! CONTENT_AFTER="$(repository_fingerprint)"; then
  FAILURES+=("could not collect repository fingerprint after gate runs")
elif [ "$CONTENT_AFTER" != "$CONTENT_BEFORE" ]; then
  FAILURES+=("repository content or index changed during gate runs")
fi

summarize "gates hardness (non-vacuity, read-only idempotence, runtime budget)"
