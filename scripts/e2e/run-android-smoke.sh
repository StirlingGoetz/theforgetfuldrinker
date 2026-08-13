#!/usr/bin/env bash
# Story 1.4 AA-2 — Android smoke runner invoked as ONE line from
# .github/workflows/mobile-e2e.yml (reactivecircus/android-emulator-runner runs
# each script line in its own `sh -c`, so no multiline control flow is allowed
# there). On flow failure, captures logcat / UI hierarchy / screencap / Maestro
# debug output BEFORE the action's step-level catch kills the emulator
# (evidence: runs 31722294731, 31717493717 "device not found" in post-steps).
set -u

apk="apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk"
adb install "$apk" || exit 1

maestro test .maestro/placeholder-smoke.yaml
rc=$?

if [ "$rc" -ne 0 ]; then
  mkdir -p mobile-e2e-diag
  timeout 60 adb -s emulator-5554 logcat -d > mobile-e2e-diag/logcat.txt || true
  timeout 60 adb -s emulator-5554 shell uiautomator dump /sdcard/window.xml || true
  timeout 60 adb -s emulator-5554 pull /sdcard/window.xml mobile-e2e-diag/window.xml || true
  timeout 30 adb -s emulator-5554 exec-out screencap -p > mobile-e2e-diag/screen.png || true
  cp -r "$HOME/.maestro/tests" mobile-e2e-diag/maestro 2>/dev/null || true
  ls -laR mobile-e2e-diag | head -50 || true
fi

exit "$rc"
