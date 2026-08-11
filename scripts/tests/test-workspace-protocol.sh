#!/usr/bin/env bash
# ATDD — Story 1.2 AC2: internal cross-package deps use workspace:* protocol only.
# Gate under test: scripts/gates/check-workspace-protocol.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-workspace-protocol.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: workspace protocol"
expect_fail_named "$GATE" "$FIX/protocol-bad"       "@forgetfuldrinker/domain" "fixture: offending dep named"
expect_fail_named "$GATE" "$FIX/protocol-bad"       "^1.0.0"                   "fixture: offending spec named"
expect_fail_named "$GATE" "$FIX/protocol-bad"       "file:"                    "fixture: local-path specifier named"

summarize "check-workspace-protocol gate (AC2)"
