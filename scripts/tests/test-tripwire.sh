#!/usr/bin/env bash
# ATDD — Story 1.4 AC1: Maestro tripwire gate honesty.
# A placeholder that no-ops green forever is forbidden (epics.md Story 1.4):
# once the app shell outgrows the placeholder (real routes appear per the
# Story 2.4 seed) while .maestro/ still contains only the placeholder flow,
# the tripwire must FAIL loudly. Green in the placeholder era AND once a real
# flow exists alongside.
# Gate under test: scripts/gates/check-maestro-tripwire.sh
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-maestro-tripwire.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures/tripwire"

expect_pass "$GATE" "$FIX/placeholder-era" "fixture: placeholder era is green"
expect_pass "$GATE" "$FIX/epic2-real" "fixture: real routes + real flow is green"
expect_fail_named "$GATE" "$FIX/epic2-stale" "tripwire" "fixture: real routes + stale placeholder-only flow fires the tripwire"
expect_fail_named "$GATE" "$FIX/epic2-nomaestro" "tripwire" "fixture: real routes + .maestro/ entirely absent fires the tripwire (step-6 hardening)"
expect_fail_named "$GATE" "$FIX/epic2-fileroute" "tripwire" "fixture: file-based route (app/log.tsx) + stale placeholder-only flow fires the tripwire (EC-8)"
# Story 2.4 (M3): real route DIRS ((tabs), log) + NO non-placeholder flow — the
# post-repoint proof the catch stays live after the shell flow is made real (2.6 retires).
expect_fail_named "$GATE" "$FIX/negative-routes-no-flow" "tripwire" "fixture: real routes (tabs/log) + only the placeholder flow fires the tripwire (2.4 post-repoint M3)"

summarize "maestro tripwire gate (AC1)"
