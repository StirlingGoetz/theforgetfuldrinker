#!/usr/bin/env bash
# ATDD — Story 1.2 AC5: packages/domain and packages/validation import nothing outside
# themselves (npm deps, cross-package, and relative escapes all rejected and named).
# Gate under test: scripts/gates/check-purity.sh
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-purity.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass       "$GATE" "$REPO_ROOT"              "repo: domain/validation purity"
expect_pass       "$GATE" "$FIX/purity-clean"       "fixture: intra-package relative imports green"
expect_fail_named "$GATE" "$FIX/purity-bad"         "zod"                            "fixture: npm import in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "@forgetfuldrinker/design-tokens" "fixture: cross-package import in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "../../validation/src/index"      "fixture: relative escape in domain named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "drizzle-orm"                     "fixture: npm import in validation named"
expect_fail_named "$GATE" "$FIX/purity-bad"         "multiline.ts"                    "fixture: multi-line npm import in domain detected"

summarize "check-purity gate (AC5)"
