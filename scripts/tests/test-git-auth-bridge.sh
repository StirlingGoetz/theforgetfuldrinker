#!/usr/bin/env bash
# Regression gate — Story 1.1 AC1, superseded 2026-08-11 by loop manual §4.4a
# (per-project named-volume credential channel; the VS Code GCM bridge no longer
# serves this project's write path).
#
# Helpers are enumerated across ALL config scopes (local/global/system; EC-3 —
# the VS Code bridge lives at system scope in the current image) and URL-scoped
# subsections ([credential "<url>"]).
#
#   State A (target): the ONLY effective helper is the §4.4a file-store on the
#     fd-github-creds volume; auth succeeds through it. This is the only
#     unconditioned pass.
#   State B (transition): the legacy bridge is the only helper. Accepted ONLY
#     pre-rebuild (GH_CONFIG_DIR unset) AND with explicit transition acceptance
#     (FD_GIT_AUTH_TRANSITION_OK=1) — B is a sunset path, never a default green
#     (BH-4/AA-4).
#   Bridge + store stacked, bridge in a post-rebuild container (GH_CONFIG_DIR
#     set), unknown helpers, or no helper at all: FAIL.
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

STORE_HELPER_VALUE="store --file /home/node/.credentials/git-credentials"

# All scopes + URL-scoped helpers. Output shape: "<scope>\t<key> <value>".
raw_helpers="$(git config --show-scope --get-regexp '^credential\..*\.helper$|^credential\.helper$' 2>/dev/null || true)"
[ -z "$raw_helpers" ] && fail "no credential.helper configured in any scope — fail closed (repo-setup.md §1 fallback rule)"

helpers=""
while IFS= read -r line; do
  kv="${line#*$'\t'}"        # strip scope
  val="${kv#* }"             # strip key ("<section>.helper <value>")
  [ -n "$val" ] || continue  # helper = "" is a reset entry, inert
  helpers+="$val"$'\n'
done <<< "$raw_helpers"
helpers="${helpers%$'\n'}"
[ -n "$helpers" ] || fail "no effective credential.helper (only reset entries) in any scope — fail closed"

helper_count="$(printf '%s\n' "$helpers" | grep -cE '\S' || true)"
is_store() { [ "$1" = "$STORE_HELPER_VALUE" ]; }

state=""
if [ "$helper_count" -eq 1 ] && is_store "$(printf '%s\n' "$helpers" | head -1)"; then
  state="A"
  [ -s /home/node/.credentials/git-credentials ] \
    || fail "State A wiring present but /home/node/.credentials/git-credentials is empty (volume token not placed — founder step, docs/devcontainer.md §2)"
elif [ "$helper_count" -eq 1 ] && printf '%s' "$helpers" | grep -qF "vscode-remote-containers"; then
  # Legacy transition state — sunset-guarded (BH-4/AA-4).
  if [ -n "${GH_CONFIG_DIR:-}" ]; then
    fail "legacy VS Code bridge helper present in a post-rebuild container (GH_CONFIG_DIR is set) — the bridge is sunset by §4.4a; post-create must have removed it"
  fi
  if [ "${FD_GIT_AUTH_TRANSITION_OK:-0}" != "1" ]; then
    fail "state B (legacy bridge only) requires explicit transition acceptance: set FD_GIT_AUTH_TRANSITION_OK=1, or rebuild + place the volume token for state A (docs/devcontainer.md §2/§4)"
  fi
  state="B"
  echo "WARN [$TEST_NAME]: transition state B accepted via FD_GIT_AUTH_TRANSITION_OK=1 — schedule rebuild+token placement; B is removed soon"
else
  enumerated="$(printf '%s\n' "$raw_helpers" | sed 's/ /…/' | tr '\n' '; ')"
  fail "ambiguous or unknown credential channel across scopes ($helper_count effective helper(s): ${enumerated}) — neither the single 4.4a file-store channel nor the legacy transition bridge"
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
# The owner explicitly approved public repository visibility on 2026-12-10.
# Require that approved remote state rather than allowing either visibility silently.
printf '%s' "$API_JSON" | grep -q '"private": *false' \
  || fail "remote repo is unexpectedly private; owner-approved public visibility is not in force"
printf '%s' "$API_JSON" | grep -q '"visibility": *"public"' \
  || fail "remote repo visibility is not public"

echo "PASS [$TEST_NAME]: state $state — non-interactive auth, no persisted token outside the sanctioned channel, remote exists with owner-approved public visibility"
