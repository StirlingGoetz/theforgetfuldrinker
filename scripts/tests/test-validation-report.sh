#!/usr/bin/env bash
# ATDD — Story 1.5 AC1/AC2: Alex validation report exists with zero open findings.
# Observable behavior (epics interleave contract): the report itself is the
# behavior. Red pre-implementation (report absent); green only after Alex's
# review + zero-tolerance remediation closes every finding.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC2 validation report"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (Alex validation not yet executed)"

# Frozen front-matter shape.
grep -q '^open_findings: 0$' "$REPORT" || fail "report front-matter lacks 'open_findings: 0' — zero-tolerance not proven"
grep -q '^gate: PASSED$' "$REPORT" || fail "report front-matter lacks 'gate: PASSED'"
grep -q '^sections_covered: 16$' "$REPORT" || fail "report front-matter lacks 'sections_covered: 16'"
grep -qF 'method: "structured self-review against external checklist — not an independent audit"' "$REPORT" \
  || fail "report front-matter 'method' honesty string absent or altered"

# All 16 sections of the community-module checklist present.
for n in $(seq 1 16); do
  grep -qE "^## (Section )?$n[. ]" "$REPORT" || fail "checklist section $n missing from report"
done

# Evidence-forcing: every COMPLIANT verdict row ("| §…" table rows only — prose
# may mention the vocabulary) carries an inline evidence reference.
if grep -E '^\| §' "$REPORT" | grep -F 'COMPLIANT' | grep -vF 'NON-COMPLIANT' | grep -vqF 'evidence:'; then
  fail "COMPLIANT verdict(s) without inline 'evidence:' — evidence-forcing rule violated (line(s): $(grep -nE '^\| §' "$REPORT" | grep -F 'COMPLIANT' | grep -vF 'NON-COMPLIANT' | grep -vF 'evidence:' | cut -d: -f1 | tr '\n' ' '))"
fi

# Findings register: zero OPEN rows; every finding row carries evidence of closing.
grep -n 'OPEN' "$REPORT" | grep -vqF 'open_findings: 0' && \
  fail "report still contains OPEN finding row(s): $(grep -n 'OPEN' "$REPORT" | grep -vF 'open_findings: 0' | cut -d: -f1 | tr '\n' ' ')" || true
if grep -qE '\| F-[0-9]+' "$REPORT"; then
  grep -E '\| F-[0-9]+' "$REPORT" | grep -vq 'Closed' && \
    fail "findings register carries non-Closed finding(s)" || true
fi

# N/A rows are justified (checklist preamble: N/A with justification).
grep -E '\| N/A' "$REPORT" | grep -vqF 'N/A —' && \
  fail "N/A verdict row(s) without justification" || true

# Spine-row coverage: every row cited by Stories 1.1–1.4 must be named.
for row in "Repo security conventions" "GitHub remote" "Stack toolchain" "Monorepo conventions" "Constitution dependency policy"; do
  grep -qF "$row" "$REPORT" || fail "spine row not covered in report: $row"
done

echo "PASS [$TEST_NAME]: report exists; 16 sections; evidence-forcing clean; zero open findings; spine rows covered"
