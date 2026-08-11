#!/usr/bin/env bash
# Gate — Story 1.1 AC5: a commit of only clean files succeeds with the gate active.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC5 clean commit passes"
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

cat > clean-doc.md <<'FIXTURE'
# Clean document
Contact the project via the GitHub noreply identity: StirlingGoetz@users.noreply.github.com
Ordinary prose, no credentials, no personal email.
FIXTURE
git add .gitleaks.toml .githooks clean-doc.md
git commit -q -m "clean content" || fail "clean commit was rejected (gate false-positive)"
[ -n "$(git rev-parse -q --verify HEAD)" ] || fail "no commit object after clean commit"

echo "PASS [$TEST_NAME]: clean commit (incl. noreply address) succeeds with gate active"
