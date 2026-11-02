#!/usr/bin/env bash
# Retire merged worktrees and branches (founder instruction 2026-11-02: "ensure
# that project guardrails ensure that all temporary worktrees and branches are
# cleaned up after their content has been merged into main").
#
# The gate (scripts/gates/check-worktree-retirement.sh) judges the live state;
# this runner performs the retirement. Both use the same engine, so the fix can
# never disagree with the guardrail.
#
# This is the fixer a red retirement gate points at:
#   VIOLATION: worktree-retirement: … retire it
#       → scripts/dev/cleanup-merged-worktrees.sh --apply
#
# Safety model: only <primary>/.worktrees/* is considered; only copies whose
# commits are ALL ancestors of origin/main are retired; anything unmerged is
# preserved; a merged copy holding real uncommitted work is BLOCKED (named,
# never deleted). Dry run by default.
#
# Usage:
#   cleanup-merged-worktrees.sh                  dry run — report only
#   cleanup-merged-worktrees.sh --apply          retire merged copies + branches
#   cleanup-merged-worktrees.sh --apply --keep-remote
#                                                 leave published branches on origin
#   cleanup-merged-worktrees.sh --verify         exit non-zero while any merged
#                                                 copy remains (post-merge ritual)
#   cleanup-merged-worktrees.sh --selftest       8 closed scratch-repo cases
set -uo pipefail
RUNNER_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$RUNNER_DIR/lib/cleanup-merged-worktrees.mjs" "$@"
