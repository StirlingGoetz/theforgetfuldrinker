#!/usr/bin/env bash
# Device-state self-cleaning gate (BMAD test-quality "Self-Cleaning" DoD;
# maestro-flows "flows must be self-contained"; founder instruction
# 2026-11-01: "All tests should clean up after themselves as a matter of
# principle").
#
# A device runner that installs an APK, clears app data, seeds a store, or
# drives flows establishes state on the owned AVD. Isolation BETWEEN trials is
# not the same as restoring AFTER the run: without an exit-path restore the last
# trial's data outlives the runner, and the next run (or the owner looking at
# the phone) inherits it. This gate proves every mutating runner restores the
# device on EVERY exit path.
#
# Judged set: each registered runner must (a) source the shared
# scripts/e2e/lib/device-cleanup.sh, (b) invoke cleanup_owned_device_state, and
# (c) do so on an exit path — either an EXIT trap or the runner's terminal
# report block, so a red arm still restores. Runners that mutate no device state
# must be registered as EXEMPT with the reason that makes them device-read-only.
# Any unclassified runner over the e2e directory fails closed: a new runner must
# be either covered or explicitly excused.
#
# Usage:
#   check-device-test-cleanup.sh [REPO_ROOT]
#   check-device-test-cleanup.sh --selftest        (closed cases, prints checked=N)
#   check-device-test-cleanup.sh --plant missing-restore|no-cleanup-lib|unclassified|vacuous
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-device-test-cleanup.mjs" "$@"
