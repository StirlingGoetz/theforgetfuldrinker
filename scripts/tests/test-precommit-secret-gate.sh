#!/usr/bin/env bash
# Gate — Story 1.1 AC3: pre-commit hook rejects a planted secret, NAMES the finding
# (RuleID present in rejection output), and creates no commit object.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 pre-commit secret gate"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -d "$REPO_ROOT/.githooks" ] || fail ".githooks/ does not exist"
for f in pre-commit pre-merge-commit prepare-commit-msg secret-pii-gate.sh; do
  [ -x "$REPO_ROOT/.githooks/$f" ] || fail ".githooks/$f missing or not executable"
done
[ -f "$REPO_ROOT/.gitleaks.toml" ] || fail ".gitleaks.toml does not exist"

# --- Scratch repo wired exactly like the real one (full .githooks/ directory) ---
cd "$SCRATCH"
git init -q -b main .
git config user.email "StirlingGoetz@users.noreply.github.com"
git config user.name "StirlingGoetz"
git config core.autocrlf false
cp "$REPO_ROOT/.gitleaks.toml" .
cp -r "$REPO_ROOT/.githooks" .
git config core.hooksPath .githooks
git add .gitleaks.toml .githooks
git commit -q --no-verify -m "baseline (scaffold only — gate proven below)"
HEAD_BEFORE="$(git rev-parse HEAD)"

# --- Plant a gitleaks-detectable test secret ---
# Key has exactly 16 chars after the AKIA prefix (default-config allowlists only the
# canonical AWS docs example; the standalone-ID rule catches the rest — verified 8.30.1).
cat > planted-secret.txt <<'FIXTURE'
aws_access_key_id = "AKIAQZ3RSXR7PLM9W2VQ"
aws_secret_access_key = "kX9vQ2mW8nJ4hB7sD3fG6aL1pR5tY0uIEXAMPL"
FIXTURE
git add planted-secret.txt

set +e
HOOK_OUTPUT="$(git commit -m "plant secret" 2>&1)"
COMMIT_EXIT=$?
set -e

[ "$COMMIT_EXIT" -ne 0 ] || fail "commit containing a planted secret SUCCEEDED (hook did not block)"
# Naming the finding: the rejection must carry a real gitleaks RuleID line — wrapper text
# alone (e.g. a missing-gitleaks fail-closed message) must NOT satisfy this assertion.
echo "$HOOK_OUTPUT" | grep -q "^RuleID:" \
  || fail "rejection does not NAME the finding (no RuleID line); output was: $HOOK_OUTPUT"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "a commit object was created despite rejection"

git reset -q

# --- Standalone access-key ID (no paired secret) must also be blocked ---
cat > planted-id.txt <<'FIXTURE'
aws_access_key_id = "AKIAQZ3RSXR7PLM9W2VQ"
FIXTURE
git add planted-id.txt
set +e
HOOK_OUTPUT2="$(git commit -m "plant standalone key id" 2>&1)"
COMMIT_EXIT2=$?
set -e
[ "$COMMIT_EXIT2" -ne 0 ] || fail "standalone AWS access key ID commit SUCCEEDED"
echo "$HOOK_OUTPUT2" | grep -q "^RuleID:" \
  || fail "standalone-ID rejection does not NAME the finding; output was: $HOOK_OUTPUT2"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "commit object created despite standalone-ID rejection"

echo "PASS [$TEST_NAME]: key+secret pair and standalone key ID rejected, findings named (RuleID), no commit objects"
