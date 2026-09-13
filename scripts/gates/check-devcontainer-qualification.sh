#!/usr/bin/env bash
# Trusted local landing/test entry point for commit-bound devcontainer evidence.
set -euo pipefail

REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
BASE_REF="${2:-${DEVCONTAINER_QUALIFICATION_BASE:-}}"
CANDIDATE_REF="${3:-${DEVCONTAINER_QUALIFICATION_CANDIDATE:-HEAD}}"

if [ -z "$BASE_REF" ]; then
  if git -C "$REPO_ROOT" rev-parse --verify -q MERGE_HEAD >/dev/null; then
    BASE_REF="HEAD"
    CANDIDATE_REF="MERGE_HEAD"
  else
    UPSTREAM="$(git -C "$REPO_ROOT" rev-parse --abbrev-ref --symbolic-full-name '@{upstream}' 2>/dev/null || true)"
    if [ -n "$UPSTREAM" ]; then
      BASE_REF="$(git -C "$REPO_ROOT" merge-base "$UPSTREAM" "$CANDIDATE_REF")"
    elif git -C "$REPO_ROOT" rev-parse --verify -q origin/main >/dev/null; then
      BASE_REF="$(git -C "$REPO_ROOT" merge-base origin/main "$CANDIDATE_REF")"
    else
      echo "devcontainer qualification gate: RED — no explicit base and no upstream/origin/main" >&2
      exit 1
    fi
  fi
fi

exec "$REPO_ROOT/scripts/dev/devcontainer-qualification.sh" verify "$BASE_REF" "$CANDIDATE_REF"
