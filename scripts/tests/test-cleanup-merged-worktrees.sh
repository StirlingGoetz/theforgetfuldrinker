#!/usr/bin/env bash
# Behavioural arms for the merged worktree/branch retirement runner
# (scripts/dev/cleanup-merged-worktrees.sh) — the half a static gate cannot
# prove, and the half its own `--selftest` keeps in-process.
#
# check-worktree-retirement.sh judges live state; this test proves the FIXER's
# CLI contract end to end in a real scratch clone with a LOCAL bare origin (no
# network): the default is a dry run, `--apply` retires only ancestry-proven
# merged copies, unmerged work survives, and the post-merge `--verify` ritual is
# red before retirement and green after.
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
RUNNER="$REPO_ROOT/scripts/dev/cleanup-merged-worktrees.sh"
FAILURES=()

[ -x "$RUNNER" ] || [ -f "$RUNNER" ] || {
	echo "cleanup runner is absent: $RUNNER" >&2
	exit 1
}

tmp="$(mktemp -d)"
cleanup() {
	local rc=$?
	rm -rf "$tmp"
	exit "$rc"
}
trap cleanup EXIT

export GIT_AUTHOR_NAME="Retirement Fixture"
export GIT_AUTHOR_EMAIL="retirement-fixture"
export GIT_COMMITTER_NAME="Retirement Fixture"
export GIT_COMMITTER_EMAIL="retirement-fixture"
export GIT_CONFIG_NOSYSTEM=1
export GIT_TERMINAL_PROMPT=0

fail() {
	FAILURES+=("$1")
	echo "FAIL: $1" >&2
}

# A scratch clone wired to a local bare origin, so remote deletion is provable.
ORIGIN="$tmp/origin.git"
WORK="$tmp/repo"
git init --bare --initial-branch=main "$ORIGIN" >/dev/null 2>&1 || {
	echo "fixture: bare origin init failed" >&2
	exit 1
}
git init --initial-branch=main "$WORK" >/dev/null 2>&1
git -C "$WORK" remote add origin "$ORIGIN"
git -C "$WORK" config user.name "Retirement Fixture"
git -C "$WORK" config user.email "retirement-fixture"
git -C "$WORK" config commit.gpgsign false
echo fixture >"$WORK/README.md"
printf '.worktrees/\n' >"$WORK/.gitignore"
git -C "$WORK" add README.md .gitignore
git -C "$WORK" commit -m "fixture: base" >/dev/null
git -C "$WORK" push -u origin main >/dev/null

make_branch() { # name, merged(true/false), published(true/false)
	local name="$1" merged="$2" published="$3"
	git -C "$WORK" checkout -b "$name" main >/dev/null 2>&1
	echo "$name" >"$WORK/$(echo "$name" | tr -c 'A-Za-z0-9' '-').txt"
	git -C "$WORK" add . >/dev/null
	git -C "$WORK" commit -m "fixture: $name" >/dev/null
	[ "$published" = true ] && git -C "$WORK" push -u origin "$name" >/dev/null 2>&1
	git -C "$WORK" checkout main >/dev/null 2>&1
	if [ "$merged" = true ]; then
		git -C "$WORK" merge --no-ff -m "fixture: merge $name" "$name" >/dev/null
		git -C "$WORK" push origin main >/dev/null
	fi
}

merged="feature/merged-arm"
live="feature/live-arm"
make_branch "$merged" true true
make_branch "$live" false true
git -C "$WORK" worktree add "$WORK/.worktrees/merged-arm" "$merged" >/dev/null 2>&1
git -C "$WORK" worktree add "$WORK/.worktrees/live-arm" "$live" >/dev/null 2>&1

# 1. Dry run is the default and mutates nothing.
bash "$RUNNER" "$WORK" >/dev/null 2>&1
if [ -d "$WORK/.worktrees/merged-arm" ] && git -C "$WORK" rev-parse --verify --quiet "refs/heads/$merged" >/dev/null; then
	echo "✓ dry run retires nothing"
else
	fail "dry run removed a merged copy without --apply"
fi

# 2. --verify is RED while merged copies remain.
if bash "$RUNNER" --verify "$WORK" >/dev/null 2>&1; then
	fail "--verify passed while a merged worktree and branch still existed"
else
	echo "✓ --verify red before retirement"
fi

# 3. --apply retires the merged copy (worktree + local + remote), keeps the live one.
bash "$RUNNER" --apply "$WORK" >/dev/null 2>&1
if [ ! -d "$WORK/.worktrees/merged-arm" ] &&
	! git -C "$WORK" rev-parse --verify --quiet "refs/heads/$merged" >/dev/null &&
	! git -C "$WORK" rev-parse --verify --quiet "refs/remotes/origin/$merged" >/dev/null; then
	echo "✓ --apply retires merged worktree, local branch, and remote branch"
else
	fail "--apply left part of the merged copy behind"
fi

if [ -d "$WORK/.worktrees/live-arm" ] && git -C "$WORK" rev-parse --verify --quiet "refs/heads/$live" >/dev/null; then
	echo "✓ --apply preserves unmerged work"
else
	fail "--apply deleted unmerged work"
fi

# 4. --verify is GREEN once the merged copy is retired (live work stays).
if bash "$RUNNER" --verify "$WORK" >/dev/null 2>&1; then
	echo "✓ --verify green after retirement"
else
	fail "--verify stayed red after retirement (unmerged work must not be a violation)"
fi

# 5. Uncommitted work in a merged copy BLOCKS retirement and is never discarded.
dirty="feature/dirty-arm"
make_branch "$dirty" true false
git -C "$WORK" worktree add "$WORK/.worktrees/dirty-arm" "$dirty" >/dev/null 2>&1
echo "unsaved" >"$WORK/.worktrees/dirty-arm/unsaved.txt"
if bash "$RUNNER" --apply "$WORK" >/dev/null 2>&1; then
	fail "apply succeeded while a merged copy held uncommitted work"
else
	if [ -f "$WORK/.worktrees/dirty-arm/unsaved.txt" ]; then
		echo "✓ uncommitted work blocks retirement and survives"
	else
		fail "uncommitted work was discarded by the runner"
	fi
fi

# 6. An unresolvable origin/main fails closed (no vacuous green).
git -C "$WORK" update-ref -d refs/remotes/origin/main
if bash "$RUNNER" --verify "$WORK" >/dev/null 2>&1; then
	fail "--verify passed with origin/main unresolvable"
else
	echo "✓ --verify fails closed without origin/main"
fi

echo
if [ "${#FAILURES[@]}" -gt 0 ]; then
	echo "cleanup-merged-worktrees tests: checked=6 failed=${#FAILURES[@]}" >&2
	exit 1
fi
echo "cleanup-merged-worktrees tests: checked=6 failed=0"
