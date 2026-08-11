#!/usr/bin/env bash
# Regression gate — Story 1.1 AC1, superseded 2026-08-11 by loop manual §4.4a
# (per-project named-volume credential channel; the VS Code GCM bridge no longer
# serves this project's write path). Dual-state during the transition window:
#   State A (rebuilt container): credential.helper is the file-store on the
#     fd-github-creds volume; auth succeeds through it.
#   State B (pre-rebuild session): the legacy bridge helper still serves auth
#     until the founder rebuilds + places the volume token (verbatim steps in
#     docs/devcontainer.md). Accepted ONLY as the in-session transition state.
# Any third state (no helper, stacked helpers, unknown helper) FAILS.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1 git auth channel (4.4a dual-state)"
cd "$REPO_ROOT"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

git rev-parse --git-dir >/dev/null 2>&1 || fail "no git repository at workspace root"
git remote get-url origin >/dev/null 2>&1 || fail "remote 'origin' not configured"

# No GitHub token as a container-level environment variable (both states)
if printenv | grep -qE "^(GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN)="; then
  fail "a GitHub token is present as an environment variable inside the container"
fi

helpers="$(git config --global --get-all credential.helper 2>/dev/null || true)"
helper_count="$(printf '%s\n' "$helpers" | grep -cE '\S' || true)"
[ "$helper_count" -le 1 ] || fail "stacked credential helpers ($helper_count) — ambiguous auth channel"

STORE_HELPER="store --file /home/node/.credentials/git-credentials"
state=""
if printf '%s' "$helpers" | grep -qF "$STORE_HELPER"; then
  state="A"
  [ -s /home/node/.credentials/git-credentials ] \
    || fail "State A wiring present but /home/node/.credentials/git-credentials is empty (volume token not placed)"
elif printf '%s' "$helpers" | grep -qF "vscode-remote-containers"; then
  state="B"
elif printf '%s' "$helpers" | grep -qE '\S'; then
  fail "unknown credential.helper '$helpers' — neither the 4.4a file-store channel nor the legacy transition bridge"
else
  fail "no credential.helper configured — fail closed (repo-setup.md §1 fallback rule)"
fi

# Non-interactive auth through the active channel
GIT_TERMINAL_PROMPT=0 timeout 30 git ls-remote origin >/dev/null 2>&1 \
  || fail "git ls-remote did not authenticate non-interactively (state $state)"

# Remote repo properties via API using the channel credential held only in memory.
CRED="$(printf 'protocol=https\nhost=github.com\n' | timeout 20 git credential fill 2>/dev/null)" \
  || fail "credential channel returned nothing for github.com"
USER_NAME="$(printf '%s\n' "$CRED" | sed -n 's/^username=//p')"
TOKEN="$(printf '%s\n' "$CRED" | sed -n 's/^password=//p')"
[ -n "$TOKEN" ] || fail "channel supplied no credential"
[ -n "$USER_NAME" ] || fail "credential channel returned no username"
API_JSON="$(printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -sf -K - \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/StirlingGoetz/theforgetfuldrinker)" \
  || { unset TOKEN CRED; fail "remote repo API lookup failed (repo missing or no access)"; }
unset TOKEN CRED
printf '%s' "$API_JSON" | grep -q '"full_name": *"StirlingGoetz/theforgetfuldrinker"' \
  || fail "remote repo full_name mismatch"
printf '%s' "$API_JSON" | grep -q '"private": *true' \
  || fail "remote repo is not private"

echo "PASS [$TEST_NAME]: state $state — non-interactive auth, no persisted token outside the sanctioned channel, remote exists and is private"
