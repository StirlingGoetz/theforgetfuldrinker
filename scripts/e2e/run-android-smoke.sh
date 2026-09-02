#!/usr/bin/env bash
# Story 1.4 AA-2 — self-contained Android smoke runner for .github/workflows/mobile-e2e.yml.
#
# Why not reactivecircus/android-emulator-runner (abandoned after 6 red runs):
#  - its post-boot setup (keyevent 82, screen_off_timeout) dies with
#    "Broken pipe (32)" on KVM-less software rendering right after boot (31731103004);
#  - it kills the emulator in its step-level catch on script failure, before any
#    post-step can capture diagnostics (31722294731, 31717493717);
#  - it executes each script: line in a separate `sh -c`, so control flow is
#    silently chopped (31722294731 "No files were found").
# Everything here tolerates the flakey KVM-less host with honest budgets and
# captures evidence INSIDE the failed attempt, before emulator kill.
set -u

SDK="${ANDROID_HOME:-/usr/local/lib/android/sdk}"
EMULATOR="$SDK/emulator/emulator"
AVDMANAGER="$SDK/cmdline-tools/latest/bin/avdmanager"
ADB="$SDK/platform-tools/adb"
SERIAL="${ANDROID_SERIAL:-emulator-5554}"
AVD_NAME="smoke"
IMAGE="system-images;android-35;default;x86_64"
APK="apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk"
BOOT_BUDGET_S=1500   # measured boots: 629–670 s on this host
EMULATOR_FLAGS="-no-window -gpu swiftshader_indirect -no-snapshot -noaudio -no-boot-anim -no-metrics"
export ANDROID_SERIAL="$SERIAL"
SMOKE_OWNED=0
EMULATOR_PID=""

adb_smoke() { timeout 30 "$ADB" -s "$SERIAL" "$@"; }

serial_registered() {
  timeout 30 "$ADB" devices 2>/dev/null | awk -v serial="$SERIAL" '$1 == serial { found = 1 } END { exit !found }'
}

stop_spawned_process() {
  [ -n "$EMULATOR_PID" ] || return 1
  if kill -0 "$EMULATOR_PID" 2>/dev/null; then
    kill "$EMULATOR_PID" 2>/dev/null || return 1
    wait "$EMULATOR_PID" 2>/dev/null || true
  fi
  EMULATOR_PID=""
}

prove_smoke_ownership() {
  local actual
  [ "$(adb_smoke get-state 2>/dev/null || true)" = "device" ] || return 1
  actual="$(adb_smoke shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')"
  [ "$actual" = "$AVD_NAME" ] || {
    echo "refusing CI device mutation: $SERIAL reports AVD '${actual:-unknown}', expected '$AVD_NAME'" >&2
    return 1
  }
  SMOKE_OWNED=1
}

adb_smoke_owned() {
  prove_smoke_ownership || return 1
  adb_smoke "$@"
}

emu_kill() {
  if [ "$SMOKE_OWNED" -eq 1 ] && prove_smoke_ownership; then
    timeout 20 "$ADB" -s "$SERIAL" emu kill >/dev/null 2>&1 || true
    local deadline=$((SECONDS + 20))
    while [ -n "$EMULATOR_PID" ] && kill -0 "$EMULATOR_PID" 2>/dev/null && [ "$SECONDS" -lt "$deadline" ]; do
      sleep 1
    done
  else
    echo "ADB ownership unavailable; cleaning only the exact emulator process started by this runner" >&2
  fi
  if [ -n "$EMULATOR_PID" ] && kill -0 "$EMULATOR_PID" 2>/dev/null; then
    stop_spawned_process || { echo "failed to stop spawned emulator pid $EMULATOR_PID" >&2; return 1; }
  else
    EMULATOR_PID=""
  fi
  SMOKE_OWNED=0
  sleep 5
  if serial_registered; then
    echo "emulator cleanup failed: $SERIAL remains registered in ADB" >&2
    return 1
  fi
}

boot_emulator() {
  SMOKE_OWNED=0
  if serial_registered; then
    echo "refusing smoke launch: $SERIAL is already registered in ADB, regardless of transport state" >&2
    return 1
  fi
  "$AVDMANAGER" delete avd -n "$AVD_NAME" >/dev/null 2>&1 || true
  # pixel_6 profile, api-35 default x86_64 — same shape as the action used.
  if ! echo no | "$AVDMANAGER" create avd -n "$AVD_NAME" -k "$IMAGE" --device pixel_6 --force; then
    echo "AVD creation failed (system image missing?)" >&2
    return 1
  fi
  "$EMULATOR" -avd "$AVD_NAME" $EMULATOR_FLAGS >/dev/null 2>&1 &
  EMULATOR_PID=$!
  # wait-for-device has NO built-in timeout — a dead emulator launch hung
  # run 31744526906 silently for 75 min until the step timeout. Fail fast.
  if ! timeout 120 "$ADB" -s "$SERIAL" wait-for-device; then
    echo "no adb device within 120s of emulator launch" >&2
    return 1
  fi
  prove_smoke_ownership || return 1
  local deadline=$((SECONDS + BOOT_BUDGET_S))
  while true; do
    local bc
    bc="$(adb_smoke shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')"
    [ "$bc" = "1" ] && return 0
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "boot budget ${BOOT_BUDGET_S}s exhausted" >&2
      return 1
    fi
    sleep 5
  done
}

settle_device() {
  prove_smoke_ownership || return 1
  # All tolerable — these wedged with Broken pipe (32) post-boot in 31731103004;
  # hard timeouts keep a wedged service from hanging the attempt silently.
  adb_smoke_owned shell input keyevent 82 >/dev/null 2>&1 || true
  adb_smoke_owned shell settings put system screen_off_timeout 2147483647 >/dev/null 2>&1 || true
  adb_smoke_owned shell settings put global window_animation_scale 0.0 >/dev/null 2>&1 || true
  adb_smoke_owned shell settings put global transition_animation_scale 0.0 >/dev/null 2>&1 || true
  adb_smoke_owned shell settings put global animator_duration_scale 0.0 >/dev/null 2>&1 || true
}

capture_diag() {
  local dir="$1"
  mkdir -p "$dir"
  if [ "$SMOKE_OWNED" -ne 1 ] || ! prove_smoke_ownership; then
    echo "device diagnostics skipped: ownership of $AVD_NAME at $SERIAL is not proven" >"$dir/ownership-not-proven.txt"
    return 0
  fi
  adb_smoke_owned logcat -d > "$dir/logcat.txt" || true
  adb_smoke_owned shell uiautomator dump /sdcard/window.xml >/dev/null 2>&1 || true
  adb_smoke_owned pull /sdcard/window.xml "$dir/window.xml" >/dev/null 2>&1 || true
  adb_smoke_owned exec-out screencap -p > "$dir/screen.png" || true
  cp -r "$HOME/.maestro/tests" "$dir/maestro" 2>/dev/null || true
  ls -laR "$dir" | head -40 || true
}

overall_rc=1
for attempt in 1 2; do
  echo "=== smoke attempt $attempt ==="
  if ! boot_emulator; then
    capture_diag "mobile-e2e-diag/attempt-$attempt" # at least stale-state evidence
    emu_kill || overall_rc=1
    continue
  fi
  if ! settle_device; then
    capture_diag "mobile-e2e-diag/attempt-$attempt"
    emu_kill || overall_rc=1
    continue
  fi
  if prove_smoke_ownership && timeout 300 "$ADB" -s "$SERIAL" install "$APK"; then
    if prove_smoke_ownership; then
      maestro --device "$SERIAL" test .maestro/shell-smoke.yaml
      overall_rc=$?
    else
      overall_rc=1
    fi
  else
    echo "adb install failed/timed out" >&2
    overall_rc=1
  fi
  if [ "$overall_rc" -ne 0 ]; then
    capture_diag "mobile-e2e-diag/attempt-$attempt"
  fi
  emu_kill || overall_rc=1
  rm -rf "$HOME/.maestro/tests" 2>/dev/null || true # keep attempt dirs disjoint
  if [ "$overall_rc" -eq 0 ]; then
    rm -rf mobile-e2e-diag # nothing to upload on green
    break
  fi
done

exit "$overall_rc"
