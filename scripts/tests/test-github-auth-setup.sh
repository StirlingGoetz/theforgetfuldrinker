#!/usr/bin/env bash
# Regression test for the one-prompt GitHub auth setup. Network and credential
# clients are mocked; no live credential or global git config is touched.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT="$REPO_ROOT/.devcontainer/setup-github-auth.sh"
TEST_NAME="AC1 GitHub auth setup diagnostics"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/bin" "$scratch/credentials/gh"
log="$scratch/calls.log"

fail() { printf 'FAIL [%s]: %s\n' "$TEST_NAME" "$1" >&2; exit 1; }

cat >"$scratch/bin/findmnt" <<'EOF'
#!/usr/bin/env bash
printf '%s\n' 'fd-github-creds'
EOF

cat >"$scratch/bin/gh" <<'EOF'
#!/usr/bin/env bash
printf 'gh %s\n' "$*" >>"$MOCK_CALL_LOG"
case "$*" in
  'auth token --hostname github.com') printf '%s\n' 'stored-test-token' ;;
  'auth login '*) cat >/dev/null ;;
  'auth status '*) ;;
  *) exit 2 ;;
esac
EOF

cat >"$scratch/bin/curl" <<'EOF'
#!/usr/bin/env bash
config="$(cat)"
[[ "$config" == *'stored-test-token'* ]] || exit 3
case "$*" in
  *'/user') printf '%s\n%s\n' '{"login":"StirlingGoetz"}' '200' ;;
  *'/repos/StirlingGoetz/theforgetfuldrinker')
    case "$MOCK_REPO_MODE" in
      missing) printf '%s\n%s\n' '{"message":"Not Found"}' '404' ;;
      readonly) printf '%s\n%s\n' '{"permissions":{"push":false}}' '200' ;;
      write) printf '%s\n%s\n' '{"permissions":{"push":true}}' '200' ;;
      *) exit 4 ;;
    esac
    ;;
  *) exit 5 ;;
esac
EOF

cat >"$scratch/bin/git" <<'EOF'
#!/usr/bin/env bash
printf 'git %s\n' "$*" >>"$MOCK_CALL_LOG"
case "$1 ${2:-}" in
  'credential approve') cat >/dev/null ;;
  *) ;;
esac
EOF
chmod +x "$scratch/bin/"*

run_setup() {
  local mode="$1"
  MOCK_REPO_MODE="$mode" \
  MOCK_CALL_LOG="$log" \
  FD_CREDENTIALS_DIR="$scratch/credentials" \
  FD_EXPECTED_CREDENTIAL_SOURCE="fd-github-creds" \
  GH_CONFIG_DIR="$scratch/credentials/gh" \
  PATH="$scratch/bin:$PATH" \
    bash "$SCRIPT" 2>&1
}

: >"$log"
if out="$(run_setup missing)"; then
  fail "repository-missing token unexpectedly passed"
fi
grep -qF 'cannot access StirlingGoetz/theforgetfuldrinker' <<<"$out" \
  || fail "repository-missing diagnostic is not specific"
grep -qF 'You will not need to paste the token again' <<<"$out" \
  || fail "repository-missing recovery does not explain stored-token reuse"
grep -qF 'credential approve' "$log" \
  && fail "repository-missing token was persisted to git before validation"

: >"$log"
if out="$(run_setup readonly)"; then
  fail "read-only token unexpectedly passed"
fi
grep -qF 'does not have write access' <<<"$out" \
  || fail "read-only diagnostic is not specific"
grep -qF 'credential approve' "$log" \
  && fail "read-only token was persisted to git before validation"

: >"$log"
out="$(run_setup write)" || fail "valid stored token did not pass: $out"
grep -qF 'GitHub authentication is ready.' <<<"$out" \
  || fail "success confirmation missing"
grep -qF 'credential approve' "$log" \
  || fail "validated token was not approved into the git credential store"
grep -qF 'git ls-remote origin' "$log" \
  || fail "final git remote verification did not run"

if grep -qF 'stored-test-token' <<<"$out" || grep -qF 'stored-test-token' "$log"; then
  fail "token leaked into command output or the mock call log"
fi

printf 'PASS [%s]\n' "$TEST_NAME"
