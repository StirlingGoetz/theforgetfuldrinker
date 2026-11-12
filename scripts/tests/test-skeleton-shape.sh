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

  # Variant 4: the root application lockfile is required
  cp -r "$FIX/shape-base-good" "$TMP/missing-root-lock"
  rm "$TMP/missing-root-lock/pnpm-lock.yaml"
  expect_fail_named "$GATE" "$TMP/missing-root-lock" "pnpm-lock.yaml" "planted: missing root lock named"

  # Variant 5: exact manifest-backed tooling lockfiles are accepted
  cp -r "$FIX/shape-base-good" "$TMP/devcontainer-tooling-lock"
  mkdir -p "$TMP/devcontainer-tooling-lock/.devcontainer/tools"
  printf '{"name":"devcontainer-tools","private":true}\n' > "$TMP/devcontainer-tooling-lock/.devcontainer/tools/package.json"
  printf 'lockfileVersion: '\''9.0'\''\nsettings: {}\nimporters:\n  .: {}\n' > "$TMP/devcontainer-tooling-lock/.devcontainer/tools/pnpm-lock.yaml"
  expect_pass "$GATE" "$TMP/devcontainer-tooling-lock" "fixture: exact devcontainer tooling lock"

  cp -r "$FIX/shape-base-good" "$TMP/opencode-tooling-lock"
  mkdir -p "$TMP/opencode-tooling-lock/.opencode"
  printf '{"name":"opencode-tools","private":true}\n' > "$TMP/opencode-tooling-lock/.opencode/package.json"
  printf '{"name":"opencode-tools","lockfileVersion":3,"requires":true,"packages":{}}\n' > "$TMP/opencode-tooling-lock/.opencode/package-lock.json"
  expect_pass "$GATE" "$TMP/opencode-tooling-lock" "fixture: exact opencode tooling lock"

  # Variant 6: an exact tooling lock path without its owner manifest is rejected
  cp -r "$FIX/shape-base-good" "$TMP/unowned-exact-lock"
  mkdir -p "$TMP/unowned-exact-lock/.opencode"
  printf '{"name":"opencode-tools","lockfileVersion":3,"requires":true,"packages":{}}\n' > "$TMP/unowned-exact-lock/.opencode/package-lock.json"
  expect_fail_named "$GATE" "$TMP/unowned-exact-lock" ".opencode/package-lock.json" "planted: unowned exact lock rejected"

  # Variant 7: lockfile allowances are exact path matches, not directory or filename patterns
  cp -r "$FIX/shape-base-good" "$TMP/nonowned-locks"
  mkdir -p \
    "$TMP/nonowned-locks/tooling" \
    "$TMP/nonowned-locks/.devcontainer/tooling" \
    "$TMP/nonowned-locks/.devcontainer/tools" \
    "$TMP/nonowned-locks/.opencode/nested"
  printf '{}\n' > "$TMP/nonowned-locks/tooling/package-lock.json"
  printf 'lockfileVersion: 9.0\n' > "$TMP/nonowned-locks/.devcontainer/tooling/pnpm-lock.yaml"
  printf '{}\n' > "$TMP/nonowned-locks/.devcontainer/tools/package-lock.json"
  printf '{}\n' > "$TMP/nonowned-locks/.opencode/nested/package-lock.json"
  expect_fail_named "$GATE" "$TMP/nonowned-locks" "tooling/package-lock.json" "planted: arbitrary lock path rejected"
  expect_fail_named "$GATE" "$TMP/nonowned-locks" ".devcontainer/tooling/pnpm-lock.yaml" "planted: sibling tooling path rejected"
  expect_fail_named "$GATE" "$TMP/nonowned-locks" ".devcontainer/tools/package-lock.json" "planted: wrong lock filename rejected"
  expect_fail_named "$GATE" "$TMP/nonowned-locks" ".opencode/nested/package-lock.json" "planted: nested neighbor rejected"
  # Exact Infinite adapter ownership; neighboring locks remain forbidden.
  cp -r "$FIX/shape-base-good" "$TMP/infinite-adapter"
  mkdir -p "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout"
  printf '{"name":"synthetic-infinite-header-timeout-adapter","private":true}\n' > "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout/package.json"
  printf '{"lockfileVersion":3}\n' > "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout/package-lock.json"
  expect_pass "$GATE" "$TMP/infinite-adapter" "fixture: exact Infinite adapter lock"
  rm "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout/package.json"
  expect_fail_named "$GATE" "$TMP/infinite-adapter" "tools/opencode-infinite-header-timeout/package-lock.json" "planted: unowned Infinite lock rejected"
  mkdir -p "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout-neighbor"
  printf '{}\n' > "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout-neighbor/package.json"
  printf '{}\n' > "$TMP/infinite-adapter/tools/opencode-infinite-header-timeout-neighbor/package-lock.json"
  expect_fail_named "$GATE" "$TMP/infinite-adapter" "tools/opencode-infinite-header-timeout-neighbor/package-lock.json" "planted: Infinite neighbor rejected"

fi

summarize "check-skeleton-shape gate (AC1)"
