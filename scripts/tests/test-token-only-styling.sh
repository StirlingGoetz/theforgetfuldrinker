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

# Hardening (loop §3 step 6): negative lengths, short/alpha hex forms, multi-offender
# files all named individually; legal number forms (non-length props, exact 0, zIndex,
# relative-unit arbitrary values, template-literal classes) + test-file exemption green.
expect_fail_named "$GATE" "$FIX/token-only-bad-negative"     "-8"                          "fixture: negative raw length named"
expect_fail_named "$GATE" "$FIX/token-only-bad-short-hex"    "#FFF"                        "fixture: short-form hex named"
expect_fail_named "$GATE" "$FIX/token-only-bad-short-hex"    "#E8A33DFF"                   "fixture: alpha-form hex named"
expect_fail_named "$GATE" "$FIX/token-only-bad-multi"        "#ABCDEF"                     "fixture: multi-offender file names the hex"
expect_fail_named "$GATE" "$FIX/token-only-bad-multi"        "41"                          "fixture: multi-offender file names the length"
expect_pass       "$GATE" "$FIX/token-only-clean-edge"       "fixture: legal number/unit forms + test-file exemption green"

summarize "check-token-only-styling gate (Story 2.1 AC2)"
