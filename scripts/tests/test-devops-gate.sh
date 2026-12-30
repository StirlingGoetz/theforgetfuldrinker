#!/usr/bin/env bash
# ATDD — Story 1.5 AC4: the DevOps gate decision recorded consistently in its
# three records: validation report front-matter ↔ docs/repo-setup.md ↔
# sprint-status.yaml. A single decision, three cross-referenced records.
# Local-only test (never CI).
set -euo pipefail
if [ "${CI:-}" = "true" ]; then echo "SKIP [AC4 DevOps gate record]: local-only harness arm"; exit 0; fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC4 DevOps gate record"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"
STATUS="_bmad-output/initiative-forgetfuldrinker/archive-v6/sprint-status.yaml"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (AC1 not yet executed)"

# Record 1: report front-matter (scoped to the YAML block, never body prose).
FM="$(awk '/^---$/{c++; next} c==1' "$REPORT")"
[ -n "$FM" ] || fail "report lacks a YAML front-matter block"
printf '%s\n' "$FM" | grep -q '^gate: PASSED$' || fail "report front-matter does not record 'gate: PASSED'"

# Record 2: repo docs (posture home — canonical per the regeneration-hazard note).
grep -qF 'DevOps gate: PASSED' docs/repo-setup.md \
  || fail "docs/repo-setup.md lacks the 'DevOps gate: PASSED' record"
grep -qF 'validation-report-story-1-5' docs/repo-setup.md \
  || fail "docs gate record does not reference the final report"

# Record 3: sprint-status.yaml gate note (if a future sprint-planning regeneration
# drops this comment block, docs §5 is canonical — hazard documented there; while
# the note exists it must name the report consistently).
grep -qF 'DevOps gate' "$STATUS" || fail "sprint-status.yaml lacks the DevOps gate note (drop hazard documented in docs/repo-setup.md §5)"

# Consistency: no conflicting gate outcome in any record (flexible variants).
if grep -qiE 'gate:[[:space:]]*(failed|fail|blocked|pending|red)' "$REPORT" docs/repo-setup.md "$STATUS"; then
  fail "conflicting gate outcome found across records"
fi

echo "PASS [$TEST_NAME]: gate decision consistent across report front-matter, docs, sprint-status"
