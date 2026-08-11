#!/usr/bin/env bash
# Gate — Story 1.1 AC4 (+ remediation coverage): pre-commit gate rejects planted PII.
# Coverage matrix: plain personal email, plus-aliased variant, fullwidth-@ (U+FF20) and
# one-dot-leader (U+2024) separator evasions, homoglyph (Cyrillic) domain, allowlist-anchor
# lookalikes that must NOT pass, and non-noreply commit METADATA (author/committer env).
# All fixture addresses use RFC 6761 .invalid TLD — fictional by construction, so this
# file's own content can never carry real PII.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC4 pre-commit PII gate (content + metadata + evasions)"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -d "$REPO_ROOT/.githooks" ] || fail ".githooks/ does not exist"
[ -f "$REPO_ROOT/.gitleaks.toml" ] || fail ".gitleaks.toml does not exist"

cd "$SCRATCH"
git init -q -b main .
git config user.email "StirlingGoetz@users.noreply.github.com"
git config user.name "StirlingGoetz"
git config core.autocrlf false
cp "$REPO_ROOT/.gitleaks.toml" .
cp -r "$REPO_ROOT/.githooks" .
git config core.hooksPath .githooks
git add .gitleaks.toml .githooks
git commit -q --no-verify -m "baseline"
HEAD_BEFORE="$(git rev-parse HEAD)"

assert_blocked() {
  local desc="$1" file="$2"
  git add "$file"
  set +e
  local out; out="$(git commit -m "plant: $desc" 2>&1)"
  local code=$?
  set -e
  [ "$code" -ne 0 ] || fail "commit containing $desc SUCCEEDED (gate did not block)"
  # Named-finding assertion: a RuleID or an explicit metadata-PII message — never wrapper text alone
  echo "$out" | grep -qE "^RuleID:|metadata PII" \
    || fail "rejection for $desc does not NAME the finding; output was: $out"
  [ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "commit object created despite rejection ($desc)"
  git reset -q
}

echo "contact: fixture.person@mail.invalid" > f-plain.txt
assert_blocked "plain personal email" f-plain.txt

echo "contact: fixture.person+dev@mail.invalid" > f-alias.txt
assert_blocked "plus-aliased personal email" f-alias.txt

printf 'contact: fixture.person\xef\xbc\xa0mail.invalid\n' > f-fullwidth.txt
assert_blocked "fullwidth-@ (U+FF20) evasion" f-fullwidth.txt

printf 'contact: fixture.person@mail\xe2\x80\xa4invalid\n' > f-onedotleader.txt
assert_blocked "one-dot-leader (U+2024) evasion" f-onedotleader.txt

printf 'contact: fixture.person@m\xd0\xb0il.invalid\n' > f-homoglyph.txt
assert_blocked "homoglyph domain (Cyrillic а) evasion" f-homoglyph.txt

echo "contact: attacker@example.com.evil.invalid" > f-anchor1.txt
assert_blocked "allowlist-prefix lookalike (example.com.evil.invalid)" f-anchor1.txt

echo "contact: x@users.noreply.github.com.evil.invalid" > f-anchor2.txt
assert_blocked "noreply-suffix lookalike domain" f-anchor2.txt

# Commit METADATA PII: clean file, poisoned author/committer identity via env
echo "clean content" > f-meta.txt
git add f-meta.txt
set +e
META_OUT="$(GIT_AUTHOR_EMAIL="fixture.person@mail.invalid" GIT_COMMITTER_EMAIL="fixture.person@mail.invalid" git commit -m "metadata PII" 2>&1)"
META_EXIT=$?
set -e
[ "$META_EXIT" -ne 0 ] || fail "commit with non-noreply author/committer env SUCCEEDED"
echo "$META_OUT" | grep -q "metadata PII" \
  || fail "metadata rejection does not name the finding; output was: $META_OUT"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "commit object created despite metadata rejection"
git reset -q

# Positive control: GitHub noreply address in content must NOT be blocked
echo "author: StirlingGoetz@users.noreply.github.com" > f-noreply-ok.txt
git add f-noreply-ok.txt
git commit -q -m "positive control: noreply address" \
  || fail "noreply address incorrectly blocked (false positive)"
git reset -q --hard "$HEAD_BEFORE" >/dev/null

echo "PASS [$TEST_NAME]: content PII (plain/alias/3 evasions/2 anchor lookalikes) + metadata PII rejected, named; noreply allowed"
