#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC3: pre-commit hook rejects a planted secret; no commit object is created.
# Red-phase scaffold turned gate: PASSES only when .githooks/pre-commit + .gitleaks.toml block secrets.
# Isolation: exercises the hook in a scratch repo (mktemp) — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC3 pre-commit secret gate"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

# --- Preconditions ---
[ -f "$REPO_ROOT/.githooks/pre-commit" ] || fail ".githooks/pre-commit does not exist"
[ -x "$REPO_ROOT/.githooks/pre-commit" ] || fail ".githooks/pre-commit is not executable"
[ -f "$REPO_ROOT/.gitleaks.toml" ] || fail ".gitleaks.toml does not exist"

# --- Scratch repo wired exactly like the real one ---
cd "$SCRATCH"
git init -q -b main .
git config user.email "StirlingGoetz@users.noreply.github.com"
git config user.name "StirlingGoetz"
git config core.autocrlf false
cp "$REPO_ROOT/.gitleaks.toml" .
mkdir .githooks
cp "$REPO_ROOT/.githooks/pre-commit" .githooks/
git config core.hooksPath .githooks
git add .gitleaks.toml
git commit -q --no-verify -m "baseline (scaffold only — gate proven below)"
HEAD_BEFORE="$(git rev-parse HEAD)"

# --- Plant a gitleaks-detectable test secret ---
# (AKIA-pattern fixture; NOT the canonical AWS docs example key, which gitleaks' default
# config allowlists — verified 2026-08-10 against gitleaks 8.30.1)
cat > planted-secret.txt <<'FIXTURE'
aws_access_key_id = "AKIAQZ3RSXAMPLE12345"
aws_secret_access_key = "kX9vQ2mW8nJ4hB7sD3fG6aL1pR5tY0uIEXAMPL"
FIXTURE
git add planted-secret.txt

# --- Attempt the violating commit ---
set +e
HOOK_OUTPUT="$(git commit -m "plant secret" 2>&1)"
COMMIT_EXIT=$?
set -e

[ "$COMMIT_EXIT" -ne 0 ] || fail "commit containing a planted secret SUCCEEDED (hook did not block)"
echo "$HOOK_OUTPUT" | grep -qiE "secret|aws|leak|finding" \
  || fail "rejection message does not name the finding; hook output was: $HOOK_OUTPUT"
[ "$(git rev-parse HEAD)" = "$HEAD_BEFORE" ] || fail "a commit object was created despite rejection"

echo "PASS [$TEST_NAME]: planted secret rejected, finding named, no commit object created"
