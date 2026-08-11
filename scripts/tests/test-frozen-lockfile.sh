#!/usr/bin/env bash
# ATDD — Story 1.2 AC2: pnpm install --frozen-lockfile succeeds with zero drift in a clean
# copy of in-repo content (tracked + untracked-non-ignored files == clean-checkout semantics;
# ignored paths like node_modules excluded).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"

[ -f "$REPO_ROOT/pnpm-lock.yaml" ]  || FAILURES+=("root pnpm-lock.yaml missing")
[ -f "$REPO_ROOT/package.json" ]    || FAILURES+=("root package.json missing")
[ -f "$REPO_ROOT/pnpm-workspace.yaml" ] || FAILURES+=("pnpm-workspace.yaml missing")

if [ "${#FAILURES[@]}" -eq 0 ]; then
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  if ( cd "$REPO_ROOT" && git ls-files -co --exclude-standard -z | tar --null --files-from=- -cf - ) | tar -x -C "$TMP"; then
    before="$(sha256sum "$TMP/pnpm-lock.yaml" | cut -d' ' -f1)"
    if ! out="$(cd "$TMP" && pnpm install --frozen-lockfile 2>&1)"; then
      FAILURES+=("pnpm install --frozen-lockfile failed in clean copy: $(printf '%s' "$out" | tail -5 | tr '\n' ' ')")
    fi
    after="$(sha256sum "$TMP/pnpm-lock.yaml" | cut -d' ' -f1)"
    [ "$before" = "$after" ] || FAILURES+=("pnpm-lock.yaml modified during frozen install (drift)")
    [ -e "$TMP/node_modules/.bin/tsc" ] || FAILURES+=("clean install did not deliver the TypeScript compiler (workspace root devDeps not wired)")
  else
    FAILURES+=("failed to build the clean copy of in-repo content")
  fi
fi

summarize "frozen-lockfile clean-install gate (AC2)"
