#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC6 + AC7: full history is secret/PII-clean with noreply-only commit
# identity, and docs/repo-setup.md records the GHAS deferred-with-trigger classification.
# Red-phase scaffold: FAILS until history exists, is clean, and the doc block is written.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC6/AC7 history hygiene + GHAS record"
cd "$REPO_ROOT"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

git rev-parse --git-dir >/dev/null 2>&1 || fail "no git repository at workspace root"
git rev-parse -q --verify HEAD >/dev/null || fail "no commits to scan"
[ -f .gitleaks.toml ] || fail ".gitleaks.toml does not exist"

# Full-history secret+PII scan (CI-equivalent of the pre-commit gate).
# Exit-code discrimination: gitleaks exits 1 = findings (report them); any other
# non-zero = tool/infrastructure error (say so — don't misreport as a leak).
command -v gitleaks >/dev/null 2>&1 || fail "gitleaks not installed — scan cannot run (infrastructure error)"
SCAN_OUT="$(mktemp)"; trap 'rm -f "$SCAN_OUT"' EXIT
set +e
gitleaks git --config .gitleaks.toml --redact --report-format json --report-path "$SCAN_OUT" . >/dev/null 2>&1
GL_EXIT=$?
set -e
case "$GL_EXIT" in
  0) : ;;
  1) fail "gitleaks full-history scan found leaks (see: gitleaks git --config .gitleaks.toml .)";;
  *) fail "gitleaks full-history scan errored (exit $GL_EXIT) — infrastructure error, not a finding";;
esac

# Author/committer identity: noreply only, across all of history.
# Rationale (hardened 2026-08-12, per 1.2/1.3 recorded-rationale precedent):
# `noreply@github.com` is GitHub's own server-side identity (committer of every
# PR merge commit created through the GitHub API/web UI, e.g. `gh pr merge`).
# It carries no personal information and is unavoidable for per-story PR merges
# under the loop manual's §2 delegation — the PII rule targets human-authored
# identities, which remain restricted to *@users.noreply.github.com.
EMAILS="$(git log --all --format='%ae%n%ce' | sort -u)"
[ -n "$EMAILS" ] || fail "no commit emails found"
while IFS= read -r email; do
  case "$email" in
    *@users.noreply.github.com) : ;;
    noreply@github.com) : ;;
    *) fail "non-noreply email in commit metadata: $email" ;;
  esac
done <<< "$EMAILS"

# GHAS classification record (AC7)
DOC="docs/repo-setup.md"
[ -f "$DOC" ] || fail "$DOC missing (manual bridge steps + GHAS classification record)"
grep -qi "GHAS" "$DOC" || fail "$DOC does not record the GHAS-gating classification"
grep -qi "deferred-with-trigger" "$DOC" || fail "$DOC missing deferred-with-trigger classification"
grep -qiE "secret scanning" "$DOC" || fail "$DOC missing secret-scanning classification"
grep -qiE "push protection" "$DOC" || fail "$DOC missing push-protection classification"
grep -qiE "gitleaks" "$DOC" || fail "$DOC missing compensating-layer naming (gitleaks)"

echo "PASS [$TEST_NAME]: history scan clean, noreply-only identity, GHAS deferred-with-trigger recorded"
