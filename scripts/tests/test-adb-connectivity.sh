#!/usr/bin/env bash
# ATDD gate — Story 1.3 AC5 (+ risk R-002/R-006): adb-over-TCP connectivity.
# Static arms (binary pinned, env wired, host steps documented) always run.
# The live arm runs `adb devices` and, when the host TCP listener is not yet up,
# FAILS WITH THE NAMED MISSING PRECONDITION — it never skips to green (E1 no-skip
# rule). Founder host-side assistance turns it green; the green run is recorded.
# Red-phase scaffold: FAILS until the adb client is installed and configured.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="AC5 adb-over-TCP connectivity"
cd "$REPO_ROOT"

source "$REPO_ROOT/scripts/tests/lib/expect.sh"

SOCKET="tcp:host.docker.internal:5037"
SERIAL=""
EXPECTED_AVD="Pixel_9_Pro_XL_015"

# --- Static: adb binary installed and pinned ------------------------------------
if ! command -v adb >/dev/null 2>&1; then
  FAILURES+=("adb client not installed (pinned platform-tools expected in image)")
else
  pin="$(node -e '
    const fs = require("fs");
    let s = fs.readFileSync(process.argv[1], "utf8").replace(/^﻿/, "");
    s = s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/([^:"'"'"'])\/\/[^\n"]*/g, "$1").replace(/,(\s*[}\]])/g, "$1");
    process.stdout.write(JSON.parse(s).build?.args?.PLATFORM_TOOLS_VERSION ?? "");
  ' "$REPO_ROOT/.devcontainer/devcontainer.json" 2>/dev/null)"
  [ -n "$pin" ] || FAILURES+=("PLATFORM_TOOLS_VERSION arg missing from devcontainer.json")
  if [ -n "${pin:-}" ]; then
    adb version 2>/dev/null | grep -qF "${pin}-" \
      || FAILURES+=("adb version does not match pinned platform-tools $pin: $(adb version 2>/dev/null | head -2 | tr '\n' ' ')")
  fi
fi

# --- Static: socket env wired in containerEnv -----------------------------------
grep -qF "ADB_SERVER_SOCKET" "$REPO_ROOT/.devcontainer/devcontainer.json" \
  || FAILURES+=("devcontainer.json: containerEnv ADB_SERVER_SOCKET missing")
grep -qF "$SOCKET" "$REPO_ROOT/.devcontainer/devcontainer.json" \
  || FAILURES+=("devcontainer.json: ADB_SERVER_SOCKET must be $SOCKET")
[ -x "$REPO_ROOT/scripts/dev/connect-project-android.sh" ] \
  || FAILURES+=("scripts/dev/connect-project-android.sh missing or not executable")

# --- Static: verbatim host-side steps documented --------------------------------
if [ -f "$REPO_ROOT/docs/devcontainer.md" ]; then
  grep -qiF "Host-side adb TCP listener" "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: verbatim host-side adb TCP listener steps missing")
  grep -qiE 'adb (-a )?.*nodaemon|adb (kill-server|start-server)|firewall' "$REPO_ROOT/docs/devcontainer.md" \
    || FAILURES+=("docs/devcontainer.md: host listener steps lack concrete adb/firewall commands")
else
  FAILURES+=("docs/devcontainer.md missing (adb host steps)")
fi

# --- Live arm: attach to the host emulator ---------------------------------------
# Fails with the named precondition until the founder enables the host TCP listener;
# goes green the moment `adb devices` shows a device from inside the container.
if command -v adb >/dev/null 2>&1; then
  # EC-7: ALWAYS probe the contract socket. An ambient ADB_SERVER_SOCKET (stale
  # export, another container's env) must never redirect the probe or green an
  # arm the contract socket can't satisfy.
  ambient="${ADB_SERVER_SOCKET:-}"
  # Placement is dynamic (serials move with AVD start order, founder-ruled
  # 2026-09-21): resolve the owned AVD's current serial on the contract socket
  # first; the readiness/identity probe then verifies that placement by name.
  if SERIAL="$(python3 "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --resolve "$EXPECTED_AVD" \
    --host host.docker.internal --port 5037 2>&1)"; then
    : > /dev/null
  else
    FAILURES+=("assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET: $SERIAL — HOST PRECONDITION: enable the host listener and start the assigned AVD")
    SERIAL=""
  fi
  state=""
  [ -z "$SERIAL" ] || state="$(ADB_SERVER_SOCKET="$SOCKET" timeout 15 adb -s "$SERIAL" get-state 2>&1)" || true
  if [ -z "$SERIAL" ] || [ "$state" != "device" ]; then
    ambient_note=""
    [ -n "$ambient" ] && [ "$ambient" != "$SOCKET" ] \
      && ambient_note=" (ambient ADB_SERVER_SOCKET=$ambient was overridden; the probe used the contract socket)"
    FAILURES+=("assigned AVD $EXPECTED_AVD at ${SERIAL:-<unresolved>} is not ready on $SOCKET: ${state:-<empty>}$ambient_note — HOST PRECONDITION: enable the host listener and start the assigned AVD")
  else
    actual_avd="$(ADB_SERVER_SOCKET="$SOCKET" timeout 15 adb -s "$SERIAL" shell getprop ro.boot.qemu.avd_name 2>&1 | tr -d '\r')" || true
    [ "$actual_avd" = "$EXPECTED_AVD" ] \
      || FAILURES+=("assigned serial $SERIAL reports AVD '${actual_avd:-unknown}', expected '$EXPECTED_AVD'")
  fi
fi

summarize "$TEST_NAME"
