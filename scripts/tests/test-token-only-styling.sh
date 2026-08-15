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

# Evasion classes closed after adversarial review (loop §3 steps 7–8, BH-3/4/5, EC-1..8):
expect_fail_named "$GATE" "$FIX/token-only-bad-namedcolor"    "white"          "fixture: named color on color prop named"
expect_fail_named "$GATE" "$FIX/token-only-bad-numericcolor"  "0xFFE8A33D"     "fixture: numeric raw color (processColor int) named"
expect_fail_named "$GATE" "$FIX/token-only-bad-colorfn"       "rgb("           "fixture: color function in string named"
expect_fail_named "$GATE" "$FIX/token-only-bad-arbitrary-more" "bg-[red]"       "fixture: arbitrary named color named"
expect_fail_named "$GATE" "$FIX/token-only-bad-arbitrary-more" "p-[13]"         "fixture: arbitrary unitless raw named"
expect_fail_named "$GATE" "$FIX/token-only-bad-arbitrary-more" "w-[10vh]"       "fixture: arbitrary viewport unit named"
expect_fail_named "$GATE" "$FIX/token-only-bad-arbitrary-more" "bg-[rgb(20,16,13)]" "fixture: arbitrary color function named"
expect_fail_named "$GATE" "$FIX/token-only-bad-nondecimal"    "0x10"           "fixture: hex numeric form named"
expect_fail_named "$GATE" "$FIX/token-only-bad-nondecimal"    "1e3"            "fixture: scientific numeric form named"
expect_fail_named "$GATE" "$FIX/token-only-bad-nondecimal"    "0.5"            "fixture: lead-dot float form named"
expect_fail_named "$GATE" "$FIX/token-only-bad-quotedkey"     "padding"        "fixture: quoted style key named"
expect_fail_named "$GATE" "$FIX/token-only-bad-quotedkey"     "7"              "fixture: computed style key value named"
expect_fail_named "$GATE" "$FIX/token-only-bad-jsxattr"       "height"         "fixture: JSX attr raw length named"
expect_fail_named "$GATE" "$FIX/token-only-bad-interp"        "13"             "fixture: interpolated raw numeral named"
expect_fail_named "$GATE" "$FIX/token-only-bad-9hex"          "#123456789"     "fixture: over-long hex run named"
expect_fail_named "$GATE" "$FIX/token-only-bad-case"          "PADDING"        "fixture: case-variant prop named"
expect_fail_named "$GATE" "$FIX/token-only-bad-elevation"     "elevation"      "fixture: non-zero elevation named (flat palette)"

summarize "check-token-only-styling gate (Story 2.1 AC2)"
