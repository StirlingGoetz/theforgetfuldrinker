#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC5: a commit of only clean files succeeds with the hook active.
# Red-phase scaffold: FAILS until .githooks/pre-commit + .gitleaks.toml exist.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC5 clean commit passes"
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

cat > clean-doc.md <<'FIXTURE'
# Clean document
Contact the project via the GitHub noreply identity: StirlingGoetz@users.noreply.github.com
Ordinary prose, no credentials, no personal email.
FIXTURE
git add clean-doc.md
git commit -q -m "clean content" || fail "clean commit was rejected (hook false-positive)"
[ -n "$(git rev-parse -q --verify HEAD)" ] || fail "no commit object after clean commit"

echo "PASS [$TEST_NAME]: clean commit (incl. noreply address) succeeds with hook active"
