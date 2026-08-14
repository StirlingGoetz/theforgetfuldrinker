#!/usr/bin/env bash
# ATDD — Story 1.5 AC1/AC2: Alex validation report exists with zero open findings.
# Observable behavior (epics interleave contract): the report itself is the
# behavior. Red pre-implementation (report absent); green only after Alex's
# review + zero-tolerance remediation closes every finding.
# Local-only test (never CI): guard per harness curation rule.
set -euo pipefail
if [ "${CI:-}" = "true" ]; then echo "SKIP [AC1/AC2 validation report]: local-only harness arm"; exit 0; fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1/AC2 validation report"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (Alex validation not yet executed)"

# Front-matter slice (between the first two --- lines) — grammar checks never
# match body prose.
FM="$(awk '/^---$/{c++; next} c==1' "$REPORT")"
[ -n "$FM" ] || fail "report lacks a YAML front-matter block"
printf '%s\n' "$FM" | grep -q '^open_findings: 0$' || fail "front-matter lacks 'open_findings: 0' — zero-tolerance not proven"
printf '%s\n' "$FM" | grep -q '^gate: PASSED$' || fail "front-matter lacks 'gate: PASSED'"
printf '%s\n' "$FM" | grep -q '^sections_covered: 16$' || fail "front-matter lacks 'sections_covered: 16'"
printf '%s\n' "$FM" | grep -qF 'method: "structured self-review against external checklist — not an independent audit"' \
  || fail "front-matter 'method' honesty string absent or altered"

# Section structure: exact heading grammar + exact count (no subsection masking).
for n in $(seq 1 16); do
  grep -qE "^## (Section )?$n\\.[[:space:]]" "$REPORT" || fail "checklist section $n missing or mis-shaped in report"
done
count=$(grep -cE '^## Section [0-9]+\.[[:space:]]' "$REPORT")
[ "$count" -eq 16 ] || fail "section count drift: expected exactly 16 '## Section N.' headings, found $count"

# Evidence-forcing: every table verdict cell "| COMPLIANT" carries non-empty evidence.
if grep -E '\| COMPLIANT' "$REPORT" | grep -vqE 'evidence:[[:space:]]*\S'; then
  fail "COMPLIANT verdict row(s) missing evidence token or carrying EMPTY evidence"
fi
grep -E '\| COMPLIANT' "$REPORT" | grep -qE 'evidence:[[:space:]]*\|' \
  && fail "COMPLIANT verdict row(s) carry empty evidence ('evidence: |')" || true

# Findings register: every F-row must be Closed (word-boundary) and never bare-Open.
grep -n 'OPEN' "$REPORT" | grep -vqF 'open_findings: 0' && \
  fail "report still contains OPEN finding row(s): $(grep -n 'OPEN' "$REPORT" | grep -vF 'open_findings: 0' | cut -d: -f1 | tr '\n' ' ')" || true
while IFS= read -r row; do
  printf '%s' "$row" | grep -qiw 'Closed' || fail "findings row without a 'Closed' disposition: ${row:0:120}"
  if printf '%s' "$row" | grep -qwE 'Open' && ! printf '%s' "$row" | grep -qiwE 'Closed'; then
    fail "findings row carries bare 'Open' status: ${row:0:120}"
  fi
done < <(grep -E '\| F-[0-9]+' "$REPORT" || true)

# N/A rows are justified (checklist preamble: N/A with justification).
grep -E '\| §' "$REPORT" | grep -F 'N/A' | grep -vqF 'N/A —' && \
  fail "N/A verdict row(s) without justification" || true
grep -F 'N/A — N/A' "$REPORT" && fail "doubled N/A verdict (authoring slip) present" || true
grep -F 'AUTHORING ERROR' "$REPORT" && fail "unmapped N/A justification leaked into report" || true

# Spine-row coverage: every row cited by Stories 1.1–1.4 must be named.
for row in "Repo security conventions" "GitHub remote" "Stack toolchain" "Monorepo conventions" "Constitution dependency policy"; do
  grep -qF "$row" "$REPORT" || fail "spine row not covered in report: $row"
done

echo "PASS [$TEST_NAME]: report exists; front-matter parsed; 16 exact sections; evidence-forcing clean; findings closed; spine rows covered"
