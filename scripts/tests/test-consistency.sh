#!/usr/bin/env bash
# ATDD — Story 1.2 AC5/AC6: tsconfig-extends chain, single root Biome config, root
# turbo.json wiring, uniform script names, @forgetfuldrinker/ naming convention.
# Gate under test: scripts/gates/check-consistency.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-consistency.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: package consistency"
expect_pass       "$GATE" "$FIX/consistency-good"   "fixture: consistent minimal tree green"
expect_fail_named "$GATE" "$FIX/consistency-bad"    "test"                           "fixture: missing 'test' script named"
expect_fail_named "$GATE" "$FIX/consistency-bad"    "@forgetfuldrinker/domain"       "fixture: unscoped name violation names required scope"
expect_fail_named "$GATE" "$FIX/consistency-bad"    "@forgetfuldrinker/config-typescript" "fixture: missing config-typescript extends named"
expect_fail_named "$GATE" "$FIX/consistency-bad"    "biome.json"                     "fixture: nested biome config named"

summarize "check-consistency gate (AC5/AC6)"
