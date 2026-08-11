#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC4: pre-commit hook rejects planted personal email (PII); no commit object created.
# Covers plain and plus-aliased variants (risk R-003); noreply address is the positive control (allowed).
# Red-phase scaffold: FAILS until .githooks/pre-commit + .gitleaks.toml PII rule exist.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC4 pre-commit PII gate"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$REPO_ROOT/.githooks/pre-commit" ] || fail ".githooks/pre-commit does not exist"
[ -f "$REPO_ROOT/.gitleaks.toml" ] || fail ".gitleaks.toml does not exist"

cd "$SCRATCH"
git init -q -b main .
git config user.email "StirlingGoetz@users.noreply.github.com"
git config user.name "StirlingGoetz"
git config core.autocrlf false
cp "$REPO_ROOT/.gitleaks.toml" .
mkdir .githooks
cp "$REPO_ROOT/.githooks/pre-commit" .githooks/
git config core.hooksPath .githooks
git commit -q --no-verify -m "baseline" --allow-empty
HEAD_BEFORE="$(git rev-parse HEAD)"

assert_blocked() {
  local desc="$1" file="$2"
  git add "$file"
  set +e
  local out; out="$(git commit -m "plant PII: $desc" 2>&1)"
  local code=$?
  set -e
  [ "$code" -ne 0 ] || fail "commit containing $desc SUCCEEDED (PII rule did not block)"
  echo "$out" | grep -qiE "pii|email|personal|leak|finding" \
    || fail "rejection for $desc does not name the finding; output was: $out"
  [ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "commit object created despite PII rejection ($desc)"
  git reset -q
}

echo "contact: fixture.person@mail.invalid" > pii-plain.txt
assert_blocked "plain personal email (fixture.person@mail.invalid)" pii-plain.txt

echo "contact: fixture.person+dev@mail.invalid" > pii-alias.txt
assert_blocked "plus-aliased personal email (fixture.person+dev@mail.invalid)" pii-alias.txt

echo "contact: fixture.person@home.invalid" > pii-real-domain.txt
assert_blocked "personal outlook email" pii-real-domain.txt

# Positive control: GitHub noreply address must NOT be blocked
echo "author: StirlingGoetz@users.noreply.github.com" > noreply-ok.txt
git add noreply-ok.txt
git commit -q -m "positive control: noreply address" \
  || fail "noreply address was incorrectly blocked (false positive — risk R-004)"

echo "PASS [$TEST_NAME]: personal emails (plain/alias/outlook) rejected with named finding; noreply allowed"
