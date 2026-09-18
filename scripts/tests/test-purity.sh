#!/usr/bin/env bash
# ATDD — Story 1.2 AC5: packages/domain and packages/validation import nothing outside
# themselves (npm deps, cross-package, and relative escapes all rejected and named).
# Gate under test: scripts/gates/check-purity.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-purity.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: domain/validation/design-tokens purity"
expect_pass       "$GATE" "$FIX/purity-clean"       "fixture: intra-package relative imports green"
expect_fail_named "$GATE" "$FIX/purity-bad"         "zod"                            "fixture: npm import in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "@forgetfuldrinker/design-tokens" "fixture: cross-package import in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "../../validation/src/index"      "fixture: relative escape in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "drizzle-orm"                     "fixture: npm import in validation named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "multiline.ts"                    "fixture: multi-line npm import in domain detected"

# 2026-08-15 ratified narrowing (DR: docs/decisions/dr-2026-08-14-zod-in-validation-*):
# declared `dependencies` allowed (exact + subpath); Expo/RN banned even if declared;
# undeclared npm still named. purity-bad above stays valid (no package.json => nothing declared).
expect_pass       "$GATE" "$FIX/purity-declared-clean" "fixture: declared dep import green (zod exact + zod/v4 subpath)"
expect_fail_named "$GATE" "$FIX/purity-declared-bad"   "expo-symbols"                  "fixture: Expo banned even with deps declared"
expect_fail_named "$GATE" "$FIX/purity-declared-bad"   "react-native"                   "fixture: React Native banned even with deps declared"
expect_fail_named "$GATE" "$FIX/purity-declared-bad"   "lodash"                         "fixture: undeclared npm import named despite zod declaration"

# Story 2.1 AC1 — design-tokens is a scanned pure package (framework-neutral, zero deps):
# planted RN import must be caught by name; relative + node:-builtin-only tree stays green.
expect_pass       "$GATE" "$FIX/purity-clean-design-tokens"       "fixture: design-tokens relative + node: imports green"
expect_fail_named "$GATE" "$FIX/purity-bad-design-tokens"         "react-native"          "fixture: RN import in design-tokens named"
expect_fail_named "$GATE" "$FIX/purity-bad-empty-src"             "no source files"       "fixture: config-only package with empty src/ fails src-scoped vacuity (EC-12)"

# Story 1.4 palette governance — apps/mobile/palette.ts imports nothing at all:
# the additive arm names any import specifier; a zero-import snapshot stays green.
expect_pass       "$GATE" "$FIX/palette-purity-clean" "fixture: zero-import governed palette green"
expect_fail_named "$GATE" "$FIX/palette-purity-bad"   "@forgetfuldrinker/design-tokens" "fixture: governed-palette import named"

summarize "check-purity gate (AC5, Story 2.1 design-tokens coverage, Story 1.4 palette arm)"
