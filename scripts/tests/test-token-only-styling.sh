#!/usr/bin/env bash
# ATDD — Story 2.1 AC2: token-only styling. packages/ui-native sources contain no raw
# color/length values (hex literals, numeric lengths on length properties, className
# arbitrary values with raw units); platform-constants module and annotated token math
# (identifiers only) are the sole sanctuaries. Gate under test:
# scripts/gates/check-token-only-styling.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-token-only-styling.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"                       "repo: ui-native token-only styling"
expect_pass       "$GATE" "$FIX/token-only-clean"            "fixture: token identifiers + annotated token math + comments green"
expect_fail_named "$GATE" "$FIX/token-only-bad-hex"          "#FF00AA"                     "fixture: raw hex literal named"
expect_fail_named "$GATE" "$FIX/token-only-bad-px"           "37"                          "fixture: raw numeric length named"
expect_fail_named "$GATE" "$FIX/token-only-bad-arbitrary"    "bg-[#E8A33D]"                "fixture: className arbitrary raw color named"
expect_fail_named "$GATE" "$FIX/token-only-empty"            "no scannable source files"   "fixture: empty package fails non-vacuous (names the emptiness)"

summarize "check-token-only-styling gate (Story 2.1 AC2)"
