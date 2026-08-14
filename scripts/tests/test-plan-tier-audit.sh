#!/usr/bin/env bash
# ATDD — Story 1.5 AC3: plan-tier boundary audited; deferred-with-trigger catalog
# complete with named compensating controls; Free-available controls verified
# active; compensating controls physically present in their files.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 plan-tier audit"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (AC1 not yet executed)"
grep -qF 'Plan-tier audit' "$REPORT" || fail "report lacks the 'Plan-tier audit' section"

# Fixed catalog of controls gated on public repo / paid plan — each must appear
# with a deferred-with-trigger posture AND a named compensating control in the
# same row.
for control in "branch-protection rulesets" "required checks" "auto-merge" "CODEOWNERS enforcement" "secret scanning" "push protection" "dependency review" "CodeQL" "environment required-reviewers"; do
  row=$(grep -F "$control" "$REPORT" || true)
  [ -n "$row" ] || fail "plan-tier catalog omits gated control: $control"
  printf '%s' "$row" | grep -qF 'deferred-with-trigger' \
    || fail "gated control not marked deferred-with-trigger: $control"
  printf '%s' "$row" | grep -qF 'compensat' \
    || fail "gated control names no compensating control: $control"
done

# Free-available controls verified ACTIVE with evidence references.
for control in "Dependabot" "GitHub Actions"; do
  row=$(grep -F "$control" "$REPORT" || true)
  [ -n "$row" ] || fail "plan-tier audit omits Free-available control: $control"
  printf '%s' "$row" | grep -qiF 'active' || fail "Free-available control not verified active: $control"
  printf '%s' "$row" | grep -qiF 'evidence' || fail "Free-available control active-claim lacks evidence: $control"
done

# Compensating controls physically present in their files (records alone are not
# proof — cross-verify the controls themselves).
grep -qF 'workflow_dispatch' .github/workflows/release.yml \
  || fail "release.yml lacks workflow_dispatch trigger (compensating control broken)"
grep -qE "confirm[[:space:]]*==?[[:space:]]*[\"']?RELEASE" .github/workflows/release.yml \
  || fail "release.yml lacks exact-literal typed confirmation (RELEASE)"
for wf in .github/workflows/dependency-review.yml .github/workflows/codeql.yml; do
  grep -qF 'GHAS-gated on GitHub Free private repos — deferred-with-trigger' "$wf" \
    || fail "$wf lacks verbatim GHAS-gating comment"
done
grep -qE 'pnpm audit' .github/workflows/ci.yml || fail "ci.yml lacks pnpm audit deps job (compensating control)"
grep -qiE 'semgrep' .github/workflows/ci.yml || fail "ci.yml lacks Semgrep CE job (compensating control)"

# API-403 / UI-only items must carry founder-verification steps somewhere in docs.
if grep -qE '403|UI-only' "$REPORT"; then
  grep -qiE 'founder step|founder-verified' "$REPORT" \
    || fail "API-403/UI-only record(s) present without founder-step records"
fi

echo "PASS [$TEST_NAME]: gated catalog complete with compensating controls; Free controls active with evidence; controls physically present"
