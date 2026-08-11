#!/usr/bin/env bash
# P2 guardrail — Story 1.1 test design: pre-commit hook completes < 10 s on a small staged set.
# Informational performance sanity (not a hard budget); guards against a hook slow enough
# to tempt --no-verify bypass.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="hook runtime sanity"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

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
git commit -q --no-verify -m "baseline"

for i in 1 2 3 4 5; do echo "clean content $i" > "file-$i.md"; done
git add .

START=$(date +%s%N)
.githooks/pre-commit
END=$(date +%s%N)
ELAPSED_MS=$(( (END - START) / 1000000 ))
BUDGET_MS=10000

[ "$ELAPSED_MS" -lt "$BUDGET_MS" ] || fail "hook took ${ELAPSED_MS}ms (budget ${BUDGET_MS}ms)"

echo "PASS [$TEST_NAME]: hook completed in ${ELAPSED_MS}ms (< ${BUDGET_MS}ms) on a 5-file staged set"
