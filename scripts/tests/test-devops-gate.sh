#!/usr/bin/env bash
# ATDD — Story 1.5 AC4: the DevOps gate decision recorded consistently in its
# three records: validation report front-matter ↔ docs/repo-setup.md ↔
# sprint-status.yaml. A single decision, three cross-referenced records.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC4 DevOps gate record"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"
STATUS="_bmad-output/implementation-artifacts/sprint-status.yaml"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (AC1 not yet executed)"

# Record 1: report front-matter.
grep -q '^gate: PASSED$' "$REPORT" || fail "report front-matter does not record 'gate: PASSED'"

# Record 2: repo docs (posture home).
grep -qF 'DevOps gate: PASSED' docs/repo-setup.md \
  || fail "docs/repo-setup.md lacks the 'DevOps gate: PASSED' record"
grep -qF 'validation-report-story-1-5' docs/repo-setup.md \
  || fail "docs gate record does not reference the final report"

# Record 3: sprint-status.yaml gate note.
grep -qF 'DevOps gate' "$STATUS" || fail "sprint-status.yaml lacks the DevOps gate note"

# Consistency: no record may assert a conflicting gate outcome elsewhere in the
# three records.
if grep -qif /dev/stdin "$REPORT" docs/repo-setup.md "$STATUS" <<<'gate: FAILED' \
  || grep -qif /dev/stdin "$REPORT" docs/repo-setup.md "$STATUS" <<<'gate: pending'; then
  fail "conflicting gate outcome found across records"
fi

echo "PASS [$TEST_NAME]: gate decision consistent across report, docs, sprint-status"
