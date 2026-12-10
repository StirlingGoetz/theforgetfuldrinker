#!/usr/bin/env bash
# ATDD gate — Story 1.1 AC2: repository initialized with correct identity, .gitignore, hooksPath, remote.
# Red-phase scaffold: FAILS until the repo is initialized and configured.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC2 repo config"
cd "$REPO_ROOT"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

git rev-parse --git-dir >/dev/null 2>&1 || fail "no git repository at workspace root"
# Default branch is 'main' (repo initialized with -b main). Worktree-safe: agent worktrees
# check out agent/<task-id> branches, so assert the main ref exists rather than HEAD == main.
git rev-parse --verify --quiet refs/heads/main >/dev/null \
  || fail "default branch is not 'main'"
[ "$(git config --local user.email || true)" = "StirlingGoetz@users.noreply.github.com" ] \
  || fail "repo-local user.email is not the GitHub noreply address (got: $(git config --local user.email || echo '<unset>'))"
[ -n "$(git config --local user.name || true)" ] || fail "repo-local user.name unset"
[ "$(git config --local core.hooksPath || true)" = ".githooks" ] \
  || fail "core.hooksPath is not '.githooks' (repo-local)"
for hook in pre-commit pre-merge-commit prepare-commit-msg secret-pii-gate.sh; do
  [ -x ".githooks/$hook" ] || fail ".githooks/$hook missing or not executable"
done
[ "$(git remote get-url origin 2>/dev/null || true)" = "https://github.com/StirlingGoetz/theforgetfuldrinker.git" ] \
  || fail "remote 'origin' is not wired to the owner-approved public repo (got: $(git remote get-url origin 2>/dev/null || echo '<none>'))"
git rev-parse -q --verify HEAD >/dev/null || fail "no initial commit exists"

# .gitignore mandated patterns (RN/Expo/pnpm/Node + secret + credential-material)
[ -f .gitignore ] || fail ".gitignore missing"
for pat in "node_modules" ".expo" ".env" "*.pem" "*.key" "*credentials*" "*.keystore"; do
  grep -qF "$pat" .gitignore || fail ".gitignore missing required pattern: $pat"
done

# A copied private host setting or publication evidence folder must remain local.
for path in "operator/t3-vpn-cidr.txt" "archive/private-publication-audit-example/summary.json"; do
  git check-ignore -q --no-index -- "$path" || fail "private operator or audit input is trackable"
done
for path in "docs/t3-vpn-cidr.example.txt" "docs/publication-audit-template.md"; do
  if git check-ignore -q --no-index -- "$path"; then fail "public example is hidden"; fi
done

echo "PASS [$TEST_NAME]: default branch main, noreply identity, hooksPath, remote, initial commit, .gitignore patterns"
