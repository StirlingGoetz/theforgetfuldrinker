#!/usr/bin/env bash
# ATDD — Story 1.2 AC4: deep cross-package imports are rejected and named; public-entry
# imports pass.
# Gate under test: scripts/gates/check-import-boundaries.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-import-boundaries.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: import boundaries"
expect_pass       "$GATE" "$FIX/boundary-clean"     "fixture: public-entry import green"
expect_fail_named "$GATE" "$FIX/boundary-bad"       "@forgetfuldrinker/domain/src/internal/thing" "fixture: deep subpath import named"
expect_fail_named "$GATE" "$FIX/boundary-bad"       "../../domain/src/index"                      "fixture: relative escape import named"
expect_fail_named "$GATE" "$FIX/boundary-bad"       "multiline.ts"                                "fixture: multi-line deep import detected and file named"
expect_fail_named "$GATE" "$FIX/boundary-bad"       "@forgetfuldrinker/domain/\""                 "fixture: trailing-slash deep import named"
expect_fail_named "$GATE" "$FIX/boundary-bad"       "absolute-path"                               "fixture: absolute-path import named"

summarize "check-import-boundaries gate (AC4)"
