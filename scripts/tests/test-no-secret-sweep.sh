#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC3 (+ risk R-003): no-secret sweep.
# The sweep gate must be committed, repeatable, green on the clean repo, and
# red-with-named-findings on every planted channel shape (persisted token file,
# token-bearing env, credential-embedded remote URL). Never a vacuous pass.
# Red-phase scaffold: FAILS until scripts/gates/check-no-secrets.sh exists.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 no-secret sweep"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

GATE="$REPO_ROOT/scripts/gates/check-no-secrets.sh"
FX="$REPO_ROOT/scripts/tests/fixtures"

# --- Gate passes on the clean repository ---------------------------------------
expect_pass "$GATE" "$REPO_ROOT" "sweep green on clean repo"

# --- Planted fixtures must fail with named findings -----------------------------
expect_fail_named "$GATE" "$FX/secrets-repo-bad" "post-create-poisoned.sh" \
  "persisted EAS token in a tracked file must be caught (finding names the file)"

# env channel: token-bearing variable names
if [ -x "$GATE" ]; then
  if out="$(bash "$GATE" "$REPO_ROOT" --env-file "$FX/secrets-env.env" 2>&1)"; then
    FAILURES+=("env-channel plant: sweep passed with GH_TOKEN/GITHUB_TOKEN planted in env")
  else
    printf '%s' "$out" | grep -qF "GH_TOKEN" \
      || FAILURES+=("env-channel failure does not name GH_TOKEN")
    printf '%s' "$out" | grep -qF "GITHUB_TOKEN" \
      || FAILURES+=("env-channel failure does not name GITHUB_TOKEN")
  fi

  # git-config channel: credential embedded in a remote URL
  if out="$(bash "$GATE" "$REPO_ROOT" --gitconfig "$FX/secrets-gitconfig" 2>&1)"; then
    FAILURES+=("gitconfig-channel plant: sweep passed with credential-embedded remote URL")
  else
    printf '%s' "$out" | grep -qiE "credential|token|url" \
      || FAILURES+=("gitconfig-channel failure does not name the credential URL finding: $(printf '%s' "$out" | head -3)")
  fi

  # non-vacuity: an empty target must not pass as clean
  empty="$(mktemp -d)"
  if bash "$GATE" "$empty" >/dev/null 2>&1; then
    FAILURES+=("sweep passed vacuously on an empty target root")
  fi
  rm -rf "$empty"
fi

summarize "$TEST_NAME"
