#!/usr/bin/env bash
# Deterministic contract test for project 015 ADB ownership and Metro routing.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="project 015 Android isolation"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

cat >"$tmp/adb" <<'FAKEADB'
#!/usr/bin/env bash
set -u
printf '%s\n' "$*" >>"$FAKE_ADB_LOG"
[ "${FAKE_REQUIRE_SOCKET:-0}" != "1" ] || [ "${ADB_SERVER_SOCKET:-}" = "tcp:host.docker.internal:5037" ] || exit 90
if [ "${1:-}" = "devices" ]; then
  echo 'List of devices attached'
  [ "${FAKE_ADB_MODE:-good}" = "occupied_offline" ] && printf 'emulator-5554\toffline\n'
  exit 0
fi
[ "${1:-}" = "-s" ] && [ "${2:-}" = "emulator-5554" ] || exit 91
shift 2
case "${1:-}" in
  get-state)
    case "${FAKE_ADB_MODE:-good}" in absent|wait_fail) exit 1 ;; occupied_offline) echo offline; exit 0 ;; esac
    echo device
    ;;
  wait-for-device)
    [ "${FAKE_ADB_MODE:-good}" = "wait_fail" ] && exit 1
    ;;
  shell)
    [ "${2:-}" = "getprop" ] && [ "${3:-}" = "ro.boot.qemu.avd_name" ] || exit 92
    count=0
    [ ! -f "$FAKE_ADB_ID_COUNT" ] || count="$(cat "$FAKE_ADB_ID_COUNT")"
    count=$((count + 1))
    printf '%s' "$count" >"$FAKE_ADB_ID_COUNT"
    [ "${FAKE_ADB_MODE:-good}" = "query_fail" ] && exit 2
    if [ "${FAKE_ADB_MODE:-good}" = "wrong" ] || { [ "${FAKE_ADB_MODE:-good}" = "recycle" ] && [ "$count" -gt 1 ]; }; then
      echo Pixel_9_Pro_XL_010
    else
      echo Pixel_9_Pro_XL_015
    fi
    ;;
  reverse)
    if [ "${2:-}" = "--list" ]; then
      case "${FAKE_ADB_MODE:-good}" in
        reverse_empty) : ;;
        reverse_wrong) echo 'host-15 tcp:8081 tcp:8081' ;;
        *) echo 'host-15 tcp:8081 tcp:8015' ;;
      esac
    else
      [ "${2:-}" = "tcp:8081" ] && [ "${3:-}" = "tcp:8015" ] || exit 93
      [ "${FAKE_ADB_MODE:-good}" = "reverse_fail" ] && exit 95
      :
    fi
    ;;
  *) exit 94 ;;
esac
FAKEADB
chmod +x "$tmp/adb"

run_connector() {
  : >"$tmp/identity-count"
  FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE="$1" PATH="$tmp:$PATH" \
    bash "$REPO_ROOT/scripts/dev/connect-project-android.sh" 2>&1
}

: >"$tmp/adb.log"
if ! good_out="$(run_connector good)"; then
  FAILURES+=("coexisting-device success case failed: $good_out")
else
  printf '%s' "$good_out" | grep -qF 'Pixel_9_Pro_XL_015 (emulator-5554)' \
    || FAILURES+=("success output does not identify the assigned AVD and serial")
  grep -qF -- '-s emulator-5554 reverse tcp:8081 tcp:8015' "$tmp/adb.log" \
    || FAILURES+=("connector did not establish the exact project Metro reverse")
  grep -qF 'emulator-5556' "$tmp/adb.log" \
    && FAILURES+=("connector touched the modeled foreign AVD emulator-5556")
fi

for mode in absent wrong query_fail; do
  : >"$tmp/adb.log"
  if bad_out="$(run_connector "$mode")"; then
    FAILURES+=("$mode assigned-target case unexpectedly passed: $bad_out")
  fi
  grep -qF ' reverse ' "$tmp/adb.log" \
    && FAILURES+=("$mode assigned-target case mutated reverse mappings")
done

for mode in reverse_fail reverse_empty reverse_wrong; do
  : >"$tmp/adb.log"
  if bad_out="$(run_connector "$mode")"; then
    FAILURES+=("$mode reverse-verification case unexpectedly passed: $bad_out")
  fi
  printf '%s' "$bad_out" | grep -qF 'ready:' \
    && FAILURES+=("$mode reverse-verification case printed a false ready result")
done

# A serial recycled after the initial precondition must be rejected immediately
# before either native runner can install, force-stop, change settings, or launch.
: >"$tmp/fake.apk"
cat >"$tmp/sqlite3" <<'FAKESQLITE'
#!/usr/bin/env bash
exit 1
FAKESQLITE
cat >"$tmp/maestro" <<'FAKEMAESTRO'
#!/usr/bin/env bash
exit 0
FAKEMAESTRO
chmod +x "$tmp/sqlite3" "$tmp/maestro"

for runner in run-store-native-arms.sh run-shell-cold-start-arms.sh; do
  : >"$tmp/adb.log"
  : >"$tmp/identity-count"
  FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=recycle \
    PATH="$tmp:$PATH" STORE_NATIVE_APK="$tmp/fake.apk" STORE_NATIVE_SEED_CMD='printf 1' \
    SHELL_COLD_OPEN_APK="$tmp/fake.apk" SHELL_COLD_OPEN_MAESTRO="$tmp/maestro" \
    bash "$REPO_ROOT/scripts/e2e/$runner" >/dev/null 2>&1 && \
    FAILURES+=("$runner unexpectedly passed after assigned-serial identity changed")
  rg -n '(^| )install( |$)|force-stop|settings (put|delete)| am (start|broadcast)' "$tmp/adb.log" >/dev/null \
    && FAILURES+=("$runner mutated a device after the assigned serial changed identity")
done

# The CI runner refuses even an offline foreign serial and owns cleanup by the
# exact PID it spawned when ADB ownership is never established.
sdk="$tmp/sdk"
mkdir -p "$sdk/platform-tools" "$sdk/emulator" "$sdk/cmdline-tools/latest/bin" "$tmp/smoke-work" "$tmp/home"
cp "$tmp/adb" "$sdk/platform-tools/adb"
cat >"$sdk/cmdline-tools/latest/bin/avdmanager" <<'FAKEAVD'
#!/usr/bin/env bash
exit 0
FAKEAVD
cat >"$sdk/emulator/emulator" <<'FAKEEMU'
#!/usr/bin/env bash
printf '%s\n' "$$" >>"$FAKE_EMULATOR_PID_FILE"
exec sleep 300
FAKEEMU
chmod +x "$sdk/platform-tools/adb" "$sdk/cmdline-tools/latest/bin/avdmanager" "$sdk/emulator/emulator"

: >"$tmp/adb.log"; : >"$tmp/identity-count"; : >"$tmp/emulator-pids"
(cd "$tmp/smoke-work" && FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" \
  FAKE_ADB_MODE=occupied_offline FAKE_EMULATOR_PID_FILE="$tmp/emulator-pids" ANDROID_HOME="$sdk" HOME="$tmp/home" \
  bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh" >/dev/null 2>&1) && \
  FAILURES+=("CI smoke runner unexpectedly passed with an offline foreign serial")
[ ! -s "$tmp/emulator-pids" ] || FAILURES+=("CI smoke runner launched an emulator while its serial was already registered offline")

: >"$tmp/adb.log"; : >"$tmp/identity-count"; : >"$tmp/emulator-pids"
(cd "$tmp/smoke-work" && FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" \
  FAKE_ADB_MODE=wait_fail FAKE_EMULATOR_PID_FILE="$tmp/emulator-pids" ANDROID_HOME="$sdk" HOME="$tmp/home" \
  bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh" >/dev/null 2>&1) || true
while IFS= read -r pid; do
  kill -0 "$pid" 2>/dev/null && FAILURES+=("CI smoke runner orphaned spawned emulator pid $pid after ADB proof failed")
done <"$tmp/emulator-pids"

for runner in run-store-native-arms.sh run-shell-cold-start-arms.sh; do
  path="$REPO_ROOT/scripts/e2e/$runner"
  grep -qF 'adb -s "$SERIAL"' "$path" \
    || FAILURES+=("$runner does not pin every adb wrapper call to the assigned serial")
  grep -qF 'EXPECTED_AVD="Pixel_9_Pro_XL_015"' "$path" \
    || FAILURES+=("$runner does not require the exact project AVD identity")
done
grep -qF '"$MAESTRO" --device "$SERIAL" test' "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" \
  || FAILURES+=("shell cold-start runner does not pin Maestro to the assigned serial")
grep -qF 'prove_smoke_ownership' "$REPO_ROOT/scripts/e2e/run-android-smoke.sh" \
  || FAILURES+=("CI smoke runner lacks an ownership proof")
grep -qF 'maestro --device "$SERIAL" test' "$REPO_ROOT/scripts/e2e/run-android-smoke.sh" \
  || FAILURES+=("CI smoke runner does not pin Maestro to its owned serial")

if rg -ni '(kill-server|start-server)' \
  "$REPO_ROOT/scripts/dev/connect-project-android.sh" "$REPO_ROOT/scripts/e2e" >/dev/null; then
  FAILURES+=("project Android automation contains a global adb lifecycle command")
fi

summarize "$TEST_NAME"
