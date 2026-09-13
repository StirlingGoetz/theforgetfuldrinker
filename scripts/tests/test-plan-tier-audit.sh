#!/usr/bin/env bash
# ATDD — Story 1.5 AC3: plan-tier boundary audited; deferred-with-trigger catalog
# complete with named compensating controls; Free-available controls verified
# active; compensating controls physically present in their files.
# Local-only test (never CI).
set -euo pipefail
if [ "${CI:-}" = "true" ]; then echo "SKIP [AC3 plan-tier audit]: local-only harness arm"; exit 0; fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 plan-tier audit"
cd "$REPO_ROOT"
REPORT="_bmad-output/infra-artifacts/validation-report-story-1-5.md"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || fail "workflow definition locations are ambiguous"

[ -f "$REPORT" ] || fail "validation report absent: $REPORT (AC1 not yet executed)"
grep -q '^## Plan-tier audit' "$REPORT" || fail "report lacks the '## Plan-tier audit' section"

# Catalog rows are table rows INSIDE the Plan-tier audit section; tokens are
# asserted on the SAME row as the control's first table appearance there (never
# blob-aggregated across lines, never borrowing from earlier report sections).
audit_row() { # <control>
  awk -v control="$1" '/^## Plan-tier audit/{f=1} f && /^\| / && index($0, control) { print; exit }' "$REPORT"
}

# Fixed catalog of controls gated on public repo / paid plan.
for control in "branch-protection rulesets" "required checks" "auto-merge" "CODEOWNERS enforcement" "secret scanning" "push protection" "dependency review" "CodeQL" "environment required-reviewers"; do
  row=$(audit_row "$control")
  [ -n "$row" ] || fail "plan-tier catalog omits gated control: $control"
  printf '%s' "$row" | grep -qF 'deferred-with-trigger' \
    || fail "gated control row not marked deferred-with-trigger: $control"
  printf '%s' "$row" | grep -qF 'compensat' \
    || fail "gated control row names no compensating control: $control"
done

# Free-available controls: word-boundary ACTIVE on the table row + evidence token,
# and no INACTIVE/SUSPENDED anywhere on that row.
for control in "Dependabot"; do
  row=$(audit_row "$control")
  [ -n "$row" ] || fail "plan-tier audit omits Free-available control: $control"
  printf '%s' "$row" | grep -qiwE 'active' || fail "Free-available control row not verified ACTIVE: $control"
  printf '%s' "$row" | grep -qiwE 'inactive|suspended' \
    && fail "Free-available control row carries INACTIVE/SUSPENDED: $control" || true
  printf '%s' "$row" | grep -qiF 'evidence' || fail "Free-available control active-claim lacks evidence: $control"
done

# GitHub Actions remains Free-available, but the owner may deliberately pause
# hosted execution by moving the fully testable definitions out of the active
# directory. Keep the historical audit row and evidence requirement while
# verifying the current repository state directly.
row=$(audit_row "GitHub Actions")
[ -n "$row" ] || fail "plan-tier audit omits Free-available control: GitHub Actions"
printf '%s' "$row" | grep -qiF 'evidence' || fail "GitHub Actions row lacks evidence"
if [ "$WORKFLOW_DIR" = ".github/workflows" ]; then
  printf '%s' "$row" | grep -qiwE 'active' || fail "active GitHub Actions definitions lack an ACTIVE audit row"
else
  grep -qF 'GitHub Actions are owner-paused' docs/ci-cd.md \
    || fail "disabled GitHub Actions definitions lack an explicit owner-pause record"
fi

# Compensating controls physically present in their files (records alone are not
# proof — cross-verify the controls themselves).
grep -qF 'workflow_dispatch' $WORKFLOW_DIR/release.yml \
  || fail "release.yml lacks workflow_dispatch trigger (compensating control broken)"
grep -qiE 'confirm.{0,8}= ?"RELEASE"' $WORKFLOW_DIR/release.yml \
  || fail "release.yml lacks exact-literal typed confirmation (RELEASE)"
for wf in $WORKFLOW_DIR/dependency-review.yml $WORKFLOW_DIR/codeql.yml; do
  grep -qF 'GHAS-gated on GitHub Free private repos — deferred-with-trigger' "$wf" \
    || fail "$wf lacks verbatim GHAS-gating comment"
done
grep -qE 'pnpm audit' $WORKFLOW_DIR/ci.yml || fail "ci.yml lacks pnpm audit deps job (compensating control)"
grep -qiE 'semgrep' $WORKFLOW_DIR/ci.yml || fail "ci.yml lacks Semgrep CE job (compensating control)"

# API-403 / UI-only items must carry founder-verification steps somewhere in docs.
if grep -qE '403|UI-only' "$REPORT"; then
  grep -qiE 'founder step|founder-verified' "$REPORT" \
    || fail "API-403/UI-only record(s) present without founder-step records"
fi

echo "PASS [$TEST_NAME]: gated catalog complete with row-anchored compensating controls; Free controls ACTIVE word-boundary; controls physically present"
