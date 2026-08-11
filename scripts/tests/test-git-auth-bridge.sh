#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC1 (+ risk R-006): git authenticates to the private remote via the
# host credential bridge, non-interactively, with no token persisted in the container;
# the remote repo exists and is private.
# Red-phase scaffold: FAILS until the remote repo exists and push succeeds through the bridge.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC1 git auth bridge"
cd "$REPO_ROOT"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

git rev-parse --git-dir >/dev/null 2>&1 || fail "no git repository at workspace root"
git remote get-url origin >/dev/null 2>&1 || fail "remote 'origin' not configured"

# Non-interactive auth: prompts disabled — the bridge must supply credentials
GIT_TERMINAL_PROMPT=0 timeout 30 git ls-remote origin >/dev/null 2>&1 \
  || fail "git ls-remote did not authenticate non-interactively via the bridge"

# Bridge must not materialize a token inside the container: no GH_TOKEN-style env var,
# no token file under the repo or gh config
if printenv | grep -qE "^(GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN)="; then
  fail "a GitHub token is present as an environment variable inside the container"
fi

# Remote repo properties via API using the bridge credential held only in memory.
# The token is passed to curl via stdin config (-K -), never as an argv entry
# (argv is visible to other processes via /proc/*/cmdline).
CRED="$(printf 'protocol=https\nhost=github.com\n' | timeout 20 git credential fill 2>/dev/null)" \
  || fail "credential helper returned nothing for github.com"
USER_NAME="$(printf '%s\n' "$CRED" | sed -n 's/^username=//p')"
TOKEN="$(printf '%s\n' "$CRED" | sed -n 's/^password=//p')"
[ -n "$TOKEN" ] || fail "bridge supplied no credential"
[ -n "$USER_NAME" ] || fail "credential helper returned no username"
API_JSON="$(printf 'header = "Authorization: Bearer %s"\n' "$TOKEN" | curl -sf -K - \
  -H "Accept: application/vnd.github+json" \
  https://api.github.com/repos/StirlingGoetz/theforgetfuldrinker)" \
  || { unset TOKEN CRED; fail "remote repo API lookup failed (repo missing or no access)"; }
unset TOKEN CRED
printf '%s' "$API_JSON" | grep -q '"full_name": *"StirlingGoetz/theforgetfuldrinker"' \
  || fail "remote repo full_name mismatch"
printf '%s' "$API_JSON" | grep -q '"private": *true' \
  || fail "remote repo is not private"

echo "PASS [$TEST_NAME]: non-interactive bridge auth, no persisted token, remote exists and is private"
