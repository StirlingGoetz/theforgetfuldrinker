#!/usr/bin/env bash
# ATDD — Story 1.2 AC1: skeleton shape + exact foundation pins.
# Gate under test: scripts/gates/check-skeleton-shape.sh
# Planted violations are mutations of the committed shape-base-good tree, built in mktemp
# (scratch-isolated, per Story 1.1 test hygiene).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-skeleton-shape.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

expect_pass "$GATE" "$REPO_ROOT"           "repo: shape + pins"
expect_pass "$GATE" "$FIX/shape-base-good" "fixture: complete minimal skeleton"

if [ -x "$GATE" ]; then
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT

  # Variant 1: missing package
  cp -r "$FIX/shape-base-good" "$TMP/missing-package"
  rm -rf "$TMP/missing-package/packages/test-utils"
  expect_fail_named "$GATE" "$TMP/missing-package" "packages/test-utils" "planted: missing package named"

  # Variant 2: forbidden directories
  cp -r "$FIX/shape-base-good" "$TMP/forbidden-dirs"
  mkdir -p "$TMP/forbidden-dirs/apps/web" "$TMP/forbidden-dirs/convex"
  printf '{"name":"web","private":true}\n' > "$TMP/forbidden-dirs/apps/web/package.json"
  printf 'planted\n' > "$TMP/forbidden-dirs/convex/README.txt"
  expect_fail_named "$GATE" "$TMP/forbidden-dirs" "apps/web" "planted: apps/web named"
  expect_fail_named "$GATE" "$TMP/forbidden-dirs" "convex"   "planted: convex/ named"

  # Variant 3: tampered TypeScript pin
  cp -r "$FIX/shape-base-good" "$TMP/pins-bad"
  sed -i 's/"typescript": "7.0.2"/"typescript": "^7.0.2"/' "$TMP/pins-bad/package.json"
  expect_fail_named "$GATE" "$TMP/pins-bad" "typescript" "planted: tampered pin names typescript"
  expect_fail_named "$GATE" "$TMP/pins-bad" "7.0.2"      "planted: tampered pin names required value"
fi

summarize "check-skeleton-shape gate (AC1)"
