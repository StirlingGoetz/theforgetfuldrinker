#!/usr/bin/env bash
# Gate — Story 1.1 , merge/cherry-pick coverage (code-review remediation, Edge finding #3):
# merge commits and cherry-picks bypass pre-commit — the gate must fire via
# pre-merge-commit and prepare-commit-msg respectively.
# Isolation: scratch repo in mktemp — never touches the real repo's history or index.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="merge/cherry-pick gate coverage"
SCRATCH="$(mktemp -d)"
trap 'rm -rf "$SCRATCH"' EXIT

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

cd "$SCRATCH"
git init -q -b main .
git config user.email "StirlingGoetz@users.noreply.github.com"
git config user.name "StirlingGoetz"
git config core.autocrlf false
cp "$REPO_ROOT/.gitleaks.toml" .
cp -r "$REPO_ROOT/.githooks" .
mkdir -p scripts/dev scripts/gates
cp "$REPO_ROOT/scripts/dev/devcontainer-qualification.sh" scripts/dev/
cp "$REPO_ROOT/scripts/gates/check-devcontainer-qualification.sh" scripts/gates/
git config core.hooksPath .githooks
git add .gitleaks.toml .githooks scripts
git commit -q --no-verify -m "baseline"
MAIN_HEAD="$(git rev-parse HEAD)"

# Side branch carrying PII (planted with --no-verify — simulating content arrived from
# anywhere the local gate didn't run, e.g. a pushed branch or web UI edit)
git checkout -q -b side
echo "contact: fixture.person@mail.invalid" > side-pii.txt
git add side-pii.txt
git commit -q --no-verify -m "side: planted PII"
SIDE_SHA="$(git rev-parse HEAD)"
git checkout -q main

# --- Merge path: must be blocked by pre-merge-commit ---
set +e
MERGE_OUT="$(git merge --no-ff --no-edit side 2>&1)"
MERGE_EXIT=$?
set -e
[ "$MERGE_EXIT" -ne 0 ] || fail "merge of PII branch SUCCEEDED (pre-merge-commit did not block)"
[ "$(git rev-parse HEAD)" = "$MAIN_HEAD" ] || fail "HEAD moved by blocked merge"
git merge --abort 2>/dev/null || git reset -q --hard "$MAIN_HEAD"

# --- Cherry-pick path: must be blocked by prepare-commit-msg gate ---
set +e
CP_OUT="$(git cherry-pick "$SIDE_SHA" 2>&1)"
CP_EXIT=$?
set -e
[ "$CP_EXIT" -ne 0 ] || fail "cherry-pick of PII commit SUCCEEDED (prepare-commit-msg gate did not block)"
[ "$(git rev-parse HEAD)" = "$MAIN_HEAD" ] || fail "HEAD moved by blocked cherry-pick"
git cherry-pick --abort 2>/dev/null || git reset -q --hard "$MAIN_HEAD"

# --- Positive control: clean side branch merges fine ---
git checkout -q -b clean-side
echo "clean side content" > clean-side.txt
git add clean-side.txt
git commit -q -m "clean side"
git checkout -q main
git merge --no-ff --no-edit -q clean-side || fail "clean merge incorrectly blocked"

# --- Devcontainer path: exact merge tree without evidence must be blocked ---
SAFE_HEAD="$(git rev-parse HEAD)"
git checkout -q -b unqualified-devcontainer
mkdir -p .devcontainer
printf '{"name":"unqualified fixture"}\n' >.devcontainer/devcontainer.json
git add .devcontainer/devcontainer.json
git commit -q --no-verify -m "plant unqualified devcontainer change"
git checkout -q main
set +e
DEVCONTAINER_OUT="$(git merge --no-ff --no-edit unqualified-devcontainer 2>&1)"
DEVCONTAINER_EXIT=$?
set -e
[ "$DEVCONTAINER_EXIT" -ne 0 ] || fail "unqualified devcontainer merge SUCCEEDED"
printf '%s\n' "$DEVCONTAINER_OUT" | grep -q 'lacks qualification evidence' \
  || fail "unqualified devcontainer merge failed without the named evidence reason"
[ "$(git rev-parse HEAD)" = "$SAFE_HEAD" ] || fail "HEAD moved by blocked devcontainer merge"
git merge --abort 2>/dev/null || git reset -q --hard "$SAFE_HEAD"

echo "PASS [$TEST_NAME]: PII merge/cherry-pick and unqualified devcontainer merge blocked; clean merge succeeds"
