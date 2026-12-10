#!/usr/bin/env bash
# Gate — Story 1.1 AC4 (+ remediation coverage): pre-commit gate rejects planted PII.
# Coverage matrix: plain personal email, plus-aliased variant, fullwidth-@ (U+FF20) and
# one-dot-leader (U+2024) separator evasions, homoglyph (Cyrillic) domain, allowlist-anchor
# lookalikes that must NOT pass, and non-noreply commit METADATA (author/committer env).
# Planted addresses are fictional; the authorized CONTACT-1 matrix loads its one
# actual literal at runtime from the independently pinned fixture, never this source.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC4 pre-commit PII gate (content + metadata + evasions)"
SCRATCH="$(mktemp -d)"
cleanup_scratch() {
  rm -rf "$SCRATCH" || { echo "FAIL [$TEST_NAME]: R5-SCRATCH-CLEANUP-FAILED" >&2; exit 1; }
  [ ! -e "$SCRATCH" ] || { echo "FAIL [$TEST_NAME]: R5-SCRATCH-STILL-EXISTS" >&2; exit 1; }
}
trap cleanup_scratch EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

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

# Final R5 CONTACT-1 matrix independently requires all six approved paths.
# The original fixture-only RED receipt remains immutable stage history.
# No planted value or hook output containing it is ever printed.
R5_FIXTURE="$REPO_ROOT/apps/mobile/src/strings/privacy-contact.fixture.json"
[ -f "$R5_FIXTURE" ] || fail "R5 CONTACT-1 oracle missing"
R5_CONTACT="$(python3 - "$R5_FIXTURE" <<'PY'
import json, sys
print(json.load(open(sys.argv[1]))['contact'])
PY
)"
validate_contact_paths() {
python3 - "$R5_FIXTURE" "$1" <<'PY'
import json, re, sys, tomllib
contact = json.load(open(sys.argv[1]))['contact']
config = tomllib.load(open(sys.argv[2], 'rb'))
rule = next(r for r in config['rules'] if r['id'] == 'pii-personal-email')
rows = [a for a in rule['allowlists'] if a.get('condition') == 'AND' and a.get('regexTarget') == 'match' and a.get('regexes') == ['^' + re.escape(contact) + '$']]
assert len(rows) == 1, 'R5-CONTACT-1-exact-AND-rule-missing'
known = ['apps/mobile/src/strings/privacy-contact.fixture.json', 'apps/mobile/app/settings.tsx', 'apps/mobile/src/strings/en.ts', 'docs/privacy-policy.md', 'website/privacy/index.html', 'privacy/index.html']
paths = rows[0]['paths']
required = ['^' + p.replace('.', r'\.') + '$' for p in known]
missing = [p for p, pattern in zip(known, required) if pattern not in paths]
unexpected = [pattern for pattern in paths if pattern not in required]
assert not missing and not unexpected and len(paths) == 6, 'R5-CONTACT-1-final-path-set-mismatch: missing=' + ','.join(missing) + '; unexpected-count=' + str(len(unexpected))
assert paths and len(set(paths)) == len(paths), 'R5-CONTACT-1-duplicate-or-empty-paths'
for pattern in paths:
    matches = [p for p in known if pattern == '^' + p.replace('.', r'\.') + '$']
    assert len(matches) == 1, 'R5-CONTACT-1-non-exact-or-unapproved-path'
    print(matches[0])
assert '^' + known[0].replace('.', r'\.') + '$' in paths, 'R5-CONTACT-1-fixture-path-missing'
PY
}
# Omission counterfactuals mutate only owned scratch copies, never candidate config.
R5_COMPLETENESS=0
for R5_OMITTED in apps/mobile/app/settings.tsx apps/mobile/src/strings/en.ts docs/privacy-policy.md website/privacy/index.html privacy/index.html; do
  python3 - "$R5_OMITTED" "$SCRATCH/omitted.toml" <<'PY'
import pathlib, sys
pattern = '^' + sys.argv[1].replace('.', r'\.') + '$'
source = pathlib.Path('.gitleaks.toml').read_text()
needle = "'''" + pattern + "'''"
assert source.count(needle) == 1, 'R5-OMISSION-PLANT-NOT-EXACT'
# Preserve array punctuation even when the omitted path is the last element.
pathlib.Path(sys.argv[2]).write_text(source.replace(needle + ',', '').replace(needle, ''))
PY
  if validate_contact_paths "$SCRATCH/omitted.toml" > "$SCRATCH/completeness.log" 2>&1; then
    fail "R5 omitted product path was accepted: $R5_OMITTED"
  fi
  grep -Fq "R5-CONTACT-1-final-path-set-mismatch: missing=$R5_OMITTED" "$SCRATCH/completeness.log" \
    || fail "R5 omission not rejected by name: $R5_OMITTED (payload withheld)"
  R5_COMPLETENESS=$((R5_COMPLETENESS + 1))
done
[ "$R5_COMPLETENESS" -eq 5 ] || fail "R5 completeness fault-plant count mismatch"
echo "PASS [R5 CONTACT-1 completeness counterfactuals]: plants=5 named-rejections=5 (separate from real-hook 6/31)"
validate_contact_paths .gitleaks.toml > "$SCRATCH/allowed-paths.txt"
mapfile -t R5_ALLOWED_PATHS < "$SCRATCH/allowed-paths.txt"
R5_POSITIVE=0
R5_NEGATIVE=0
write_contact_plant() {
  mkdir -p "$(dirname "$1")"
  # JSON remains a literal at the exact fixture path; all other scratch plants
  # also use JSON, avoiding any change to the scanner's actual match bytes.
  python3 - "$1" "$2" <<'PY'
import json, pathlib, sys
pathlib.Path(sys.argv[1]).write_text(json.dumps({'contact': sys.argv[2]}) + '\n')
PY
}
assert_contact_blocked() {
  local desc="$1" file="$2" value="$3" out code
  write_contact_plant "$file" "$value"
  git add "$file"
  set +e
  out="$(git commit -m "R5 negative: $desc" 2>&1)"
  code=$?
  set -e
  [ "$code" -ne 0 ] || fail "R5 $desc unexpectedly committed"
  echo "$out" | grep -qE '^RuleID:[[:space:]]+pii-personal-email' \
    || fail "R5 $desc did not name pii-personal-email (payload withheld)"
  [ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "R5 $desc changed scratch HEAD"
  git reset -q --hard "$HEAD_BEFORE" >/dev/null
  rm -f "$file"
  R5_NEGATIVE=$((R5_NEGATIVE + 1))
}
assert_contact_blocked "same literal outside approved paths" docs/unapproved-contact.txt "$R5_CONTACT"
for R5_PATH in "${R5_ALLOWED_PATHS[@]}"; do
  write_contact_plant "$R5_PATH" "$R5_CONTACT"
  git add "$R5_PATH"
  set +e
  R5_OUT="$(git commit -q -m "R5 positive: exact literal and exact path" 2>&1)"
  R5_CODE=$?
  set -e
  [ "$R5_CODE" -eq 0 ] || fail "R5 exact literal/path falsely blocked (payload withheld)"
  [ "$(git rev-parse HEAD)" != "$HEAD_BEFORE" ] || fail "R5 positive created no commit"
  git reset -q --hard "$HEAD_BEFORE" >/dev/null
  R5_POSITIVE=$((R5_POSITIVE + 1))
  assert_contact_blocked "nested path lookalike" "nested/$R5_PATH" "$R5_CONTACT"
  assert_contact_blocked "filename suffix lookalike" "$R5_PATH.extra" "$R5_CONTACT"
  assert_contact_blocked "domain suffix lookalike" "$R5_PATH" "$R5_CONTACT.evil.invalid"
  assert_contact_blocked "localpart prefix lookalike" "$R5_PATH" "x$R5_CONTACT"
  assert_contact_blocked "other fictional address" "$R5_PATH" "fixture.person@mail.invalid"
done
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "R5 matrix did not restore scratch HEAD"
[ -z "$(git diff --cached --name-only)" ] || fail "R5 matrix left staged state"
[ "$R5_POSITIVE" -eq 6 ] || fail "R5 final real-hook positives must be exactly 6"
[ "$R5_NEGATIVE" -eq 31 ] || fail "R5 final real-hook named negatives must be exactly 31"
unset R5_CONTACT R5_OUT
echo "PASS [R5 CONTACT-1 real-hook matrix]: positives=$R5_POSITIVE negatives=$R5_NEGATIVE; named pii-personal-email; HEAD restored"

echo "PASS [$TEST_NAME]: content PII (plain/alias/3 evasions/2 anchor lookalikes) + metadata PII rejected, named; noreply allowed"
