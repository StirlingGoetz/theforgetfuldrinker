#!/usr/bin/env bash
# E2E suite, token-capped. The underlying runners (scripts/e2e/) are already fail-fast:
# hard boot/adb budgets, maestro halts on first failed flow. This wrapper adds the
# output cap: PASS line on green; failing names + diffs + 35-line tail on red.
# Usage: scripts/dev/test-e2e.sh [smoke|shell-arms|epic3|catalog-performance|identity-suggestions|android-smoke|arms]
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"

SUITE="${1:-smoke}"
PREPARE=()
RUNNER=()
case "$SUITE" in
  smoke)
    PREPARE=(bash "$REPO_ROOT/scripts/dev/connect-project-android.sh")
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" --smoke-only)
    ;;
  shell-arms)
    PREPARE=(bash "$REPO_ROOT/scripts/dev/connect-project-android.sh")
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh")
    ;;
  epic3)
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-epic3-device-arms.sh")
    ;;
  catalog-performance)
    PREPARE=(bash "$REPO_ROOT/scripts/dev/connect-project-android.sh")
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-catalog-performance-arm.sh")
    ;;
  identity-suggestions)
    # Maestro-free adb/uiautomator arm: it resolves the owned AVD on the contract
    # socket itself (the epic3 precedent) and asserts the own-record suggestion
    # census through the real capture/edit UI.
    RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-identity-suggestion-device.sh")
    ;;
  android-smoke)            RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh") ;;
  arms|store-native-arms)   RUNNER=(bash "$REPO_ROOT/scripts/e2e/run-store-native-arms.sh") ;;
  *) echo "unknown E2E suite '$SUITE' (expected: smoke|shell-arms|epic3|catalog-performance|identity-suggestions|android-smoke|arms)" >&2; exit 2 ;;
esac

run_selected() {
  if [ "$SUITE" = "smoke" ] || [ "$SUITE" = "shell-arms" ] || [ "$SUITE" = "catalog-performance" ]; then
    if [ "${SHELL_COLD_OPEN_PKG:-com.forgetfuldrinker}" != "com.forgetfuldrinker" ]; then
      echo "PRECONDITION-MISSING: local smoke package must be com.forgetfuldrinker; refusing device mutation" >&2
      return 1
    fi
    if ! command -v python3 >/dev/null 2>&1; then
      echo "PRECONDITION-MISSING: python3 is unavailable for the AVD placement probe" >&2
      return 1
    fi
    # Placement proof is dynamic (serials move with AVD start order, founder-ruled
    # 2026-09-21): resolve the owned AVD on Maestro's fixed loopback bridge.
    if ! placement="$(python3 "$REPO_ROOT/scripts/dev/check-local-project-adb.py" \
      --resolve "Pixel_9_Pro_XL_015" --host 127.0.0.1 --port 5037 2>&1)"; then
      echo "PRECONDITION-MISSING: local Maestro ADB bridge does not expose Pixel_9_Pro_XL_015 (no resolved emulator placement): $placement" >&2
      return 1
    fi
  fi
  [ "${#PREPARE[@]}" -eq 0 ] || "${PREPARE[@]}" || return
  "${RUNNER[@]}"
}

run_capped "e2e:$SUITE" -- run_selected
