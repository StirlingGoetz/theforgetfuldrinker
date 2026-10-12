#!/usr/bin/env bash
# P2 guardrail — Story 1.1 test design: gate scripts are idempotent and leave no residue.
# Runs the three hook-behavior gates twice in the REAL repo and asserts (a) identical
# verdicts across runs and (b) working tree/index untouched (all fixture activity is
# scratch-isolated in mktemp).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="gate idempotence + isolation"
cd "$REPO_ROOT"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
. "$REPO_ROOT/scripts/tests/lib/repository-fingerprint.sh"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

run_gates() {
  local verdicts=""
  for t in test-precommit-secret-gate test-precommit-pii-gate test-precommit-clean-pass test-merge-cherrypick-gates; do
    if "scripts/tests/$t.sh" >/dev/null 2>&1; then verdicts="$verdicts $t=PASS"; else verdicts="$verdicts $t=FAIL"; fi
  done
  echo "$verdicts"
}

HEAD_BEFORE="$(git rev-parse HEAD)"
TREE_BEFORE="$(git status --porcelain)"
CONTENT_BEFORE="$(repository_fingerprint)" || fail "could not fingerprint repository before gate runs"
V1="$(run_gates)"
[ -z "$(printf '%s' "$V1" | grep -o 'FAIL' || true)" ] || fail "a gate FAILED during first run:$V1"

TREE_MID="$(git status --porcelain)"
[ "$TREE_MID" = "$TREE_BEFORE" ] || fail "working tree/index polluted by first gate run"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "HEAD moved during first gate run"
CONTENT_AFTER="$(repository_fingerprint)" || fail "could not fingerprint repository after first gate run"
[ "$CONTENT_AFTER" = "$CONTENT_BEFORE" ] || fail "repository content or index changed during first gate run"

V2="$(run_gates)"
[ "$V1" = "$V2" ] || fail "non-identical verdicts across runs: [$V1] vs [$V2]"
[ "$(git status --porcelain)" = "$TREE_BEFORE" ] || fail "working tree/index polluted by second gate run"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "HEAD moved during gate runs — real history touched"
CONTENT_AFTER="$(repository_fingerprint)" || fail "could not fingerprint repository after gate runs"
[ "$CONTENT_AFTER" = "$CONTENT_BEFORE" ] || fail "repository content or index changed during gate runs"

echo "PASS [$TEST_NAME]: identical verdicts across two runs; tree, index, and HEAD untouched"
