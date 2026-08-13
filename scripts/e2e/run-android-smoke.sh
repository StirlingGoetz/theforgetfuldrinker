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

emu_kill() { timeout 20 "$ADB" -s "$SERIAL" emu kill >/dev/null 2>&1 || true; sleep 5; }

boot_emulator() {
  "$AVDMANAGER" delete avd -n "$AVD_NAME" >/dev/null 2>&1 || true
  # pixel_6 profile, api-35 default x86_64 — same shape as the action used.
  if ! echo no | "$AVDMANAGER" create avd -n "$AVD_NAME" -k "$IMAGE" --device pixel_6 --force; then
    echo "AVD creation failed (system image missing?)" >&2
    return 1
  fi
  "$EMULATOR" -avd "$AVD_NAME" $EMULATOR_FLAGS >/dev/null 2>&1 &
  # wait-for-device has NO built-in timeout — a dead emulator launch hung
  # run 31744526906 silently for 75 min until the step timeout. Fail fast.
  if ! timeout 120 "$ADB" wait-for-device; then
    echo "no adb device within 120s of emulator launch" >&2
    return 1
  fi
  local deadline=$((SECONDS + BOOT_BUDGET_S))
  while true; do
    local bc
    bc=$("$ADB" -s "$SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')
    [ "$bc" = "1" ] && return 0
    if [ "$SECONDS" -ge "$deadline" ]; then
      echo "boot budget ${BOOT_BUDGET_S}s exhausted" >&2
      return 1
    fi
    sleep 5
  done
}

settle_device() {
  # All tolerable — these wedged with Broken pipe (32) post-boot in 31731103004;
  # hard timeouts keep a wedged service from hanging the attempt silently.
  timeout 20 "$ADB" -s "$SERIAL" shell input keyevent 82 >/dev/null 2>&1 || true
  timeout 20 "$ADB" -s "$SERIAL" shell settings put system screen_off_timeout 2147483647 >/dev/null 2>&1 || true
  timeout 20 "$ADB" -s "$SERIAL" shell settings put global window_animation_scale 0.0 >/dev/null 2>&1 || true
  timeout 20 "$ADB" -s "$SERIAL" shell settings put global transition_animation_scale 0.0 >/dev/null 2>&1 || true
  timeout 20 "$ADB" -s "$SERIAL" shell settings put global animator_duration_scale 0.0 >/dev/null 2>&1 || true
}

capture_diag() {
  local dir="$1"
  mkdir -p "$dir"
  timeout 60 "$ADB" -s "$SERIAL" logcat -d > "$dir/logcat.txt" || true
  timeout 60 "$ADB" -s "$SERIAL" shell uiautomator dump /sdcard/window.xml >/dev/null 2>&1 || true
  timeout 60 "$ADB" -s "$SERIAL" pull /sdcard/window.xml "$dir/window.xml" >/dev/null 2>&1 || true
  timeout 30 "$ADB" -s "$SERIAL" exec-out screencap -p > "$dir/screen.png" || true
  cp -r "$HOME/.maestro/tests" "$dir/maestro" 2>/dev/null || true
  ls -laR "$dir" | head -40 || true
}

overall_rc=1
for attempt in 1 2; do
  echo "=== smoke attempt $attempt ==="
  if ! boot_emulator; then
    capture_diag "mobile-e2e-diag/attempt-$attempt" # at least stale-state evidence
    emu_kill
    continue
  fi
  settle_device
  if timeout 300 "$ADB" -s "$SERIAL" install "$APK"; then
    maestro test .maestro/placeholder-smoke.yaml
    overall_rc=$?
  else
    echo "adb install failed/timed out" >&2
    overall_rc=1
  fi
  if [ "$overall_rc" -ne 0 ]; then
    capture_diag "mobile-e2e-diag/attempt-$attempt"
  fi
  emu_kill
  rm -rf "$HOME/.maestro/tests" 2>/dev/null || true # keep attempt dirs disjoint
  if [ "$overall_rc" -eq 0 ]; then
    rm -rf mobile-e2e-diag # nothing to upload on green
    break
  fi
done

exit "$overall_rc"
