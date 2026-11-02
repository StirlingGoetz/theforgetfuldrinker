#!/usr/bin/env bash
# Worktree & branch retirement gate (founder instruction 2026-11-02: "ensure
# that project guardrails ensure that all temporary worktrees and branches are
# cleaned up after their content has been merged into main").
#
# Every project change gets a short-lived branch in a dedicated worktree, and
# the implementation loop does the same per story. Merging a PR does not retire
# that copy: the branch lingers locally and on the remote, and the directory
# lingers on disk looking like live work. This gate makes retirement a
# guardrail instead of a habit.
#
# Judged set (registry-free — the live git state is the registry):
#   MERGED  every commit the copy carries is an ancestor of origin/main.
#           Nothing is left to preserve, so the copy existing IS the violation:
#           the worktree, the local branch, and the published remote branch all
#           have to go.
#   ACTIVE  some commit is not an ancestor of origin/main. The copy holds
#           unrecovered work; it must stay and is never a violation.
#
# Provenance rules:
#   - Ancestry of the SHA is the only merge proof. A PR's merged state is a
#     human-facing signal, never evidence: a squash or rebase merge rewrites the
#     commits, so such a copy reads ACTIVE and is protected (fail-closed — the
#     gate never demands deleting work it cannot prove landed). The repo's
#     merge-commit policy keeps retirement provable.
#   - Only <primary>/.worktrees/* is judged. Copies registered from another path
#     namespace (host checkouts seen from inside the container) are counted as
#     out-of-policy and never touched.
#   - Uncommitted work inside a merged copy is named in the violation, so the
#     operator sees unrecovered work instead of it disappearing with a checkout.
#
# Usage:
#   check-worktree-retirement.sh [REPO_ROOT]
#   check-worktree-retirement.sh --selftest   (13 closed real-git cases, checked=13)
#   check-worktree-retirement.sh --plant <arm>
#       merged-worktree | merged-branch | merged-remote | vacuous
#           must FAIL with a named VIOLATION:
#       unmerged-protected | squash-caveat
#           negative controls — must PASS (the detector never over-fires)
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-worktree-retirement.mjs" "$@"
