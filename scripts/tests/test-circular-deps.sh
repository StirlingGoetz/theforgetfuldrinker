#!/usr/bin/env bash
# ATDD — Story 1.2 AC3: circular-dependency gate fails and names the cycle; removing the
# cycle returns the gate to green.
# Gate under test: scripts/gates/check-circular-deps.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-circular-deps.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: no cycles"
expect_pass       "$GATE" "$FIX/cycle-clean"        "fixture: clean twin (cycle removed) green"
expect_fail_named "$GATE" "$FIX/cycle-bad"          "cycle"                        "fixture: failure announces a cycle"
expect_fail_named "$GATE" "$FIX/cycle-bad"          "@forgetfuldrinker/domain"     "fixture: cycle names domain"
expect_fail_named "$GATE" "$FIX/cycle-bad"          "@forgetfuldrinker/validation" "fixture: cycle names validation"

summarize "check-circular-deps gate (AC3)"
