#!/usr/bin/env bash
# Fail closed when Project 015's host-owned AVD is not ready for device testing.
# This probe never manages the emulator or the shared ADB server.
set -euo pipefail

readonly ADB_SOCKET="${PROJECT_ANDROID_HEALTH_ADB_SOCKET:-tcp:host.docker.internal:5037}"
readonly SERIAL="emulator-5554"
readonly EXPECTED_AVD="Pixel_9_Pro_XL_015"
readonly COMMAND_TIMEOUT="${PROJECT_ANDROID_HEALTH_TIMEOUT_SECONDS:-10}"
readonly UI_DUMP="/data/local/tmp/project-015-health-$$-window.xml"

fail() {
	printf 'PRECONDITION-MISSING: %s health check failed: %s; host cold boot required\n' \
		"$EXPECTED_AVD ($SERIAL)" "$*" >&2
	exit 1
}

[[ "$COMMAND_TIMEOUT" =~ ^[1-9][0-9]*$ ]] \
	|| fail "PROJECT_ANDROID_HEALTH_TIMEOUT_SECONDS must be a positive integer"
command -v adb >/dev/null 2>&1 || fail "adb client is unavailable"

adb_health() {
	ADB_SERVER_SOCKET="$ADB_SOCKET" timeout "$COMMAND_TIMEOUT" adb -s "$SERIAL" "$@"
}

state="$(adb_health get-state 2>/dev/null || true)"
[ "$state" = "device" ] || fail "device state is '${state:-missing}'"

actual_avd="$(adb_health shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r' || true)"
[ "$actual_avd" = "$EXPECTED_AVD" ] \
	|| fail "serial reports AVD '${actual_avd:-unknown}'"

boot_completed="$(adb_health shell getprop sys.boot_completed 2>/dev/null | tr -d '\r' || true)"
[ "$boot_completed" = "1" ] || fail "sys.boot_completed is '${boot_completed:-unset}'"

boot_animation="$(adb_health shell getprop init.svc.bootanim 2>/dev/null | tr -d '\r' || true)"
[ "$boot_animation" = "stopped" ] \
	|| fail "boot animation is '${boot_animation:-unknown}' despite boot completion"

for service_name in activity package window; do
	service_state="$(adb_health shell service check "$service_name" 2>/dev/null | tr -d '\r' || true)"
	printf '%s\n' "$service_state" | grep -qF "Service $service_name: found" \
		|| fail "Android service '$service_name' is unavailable"
done

adb_health shell uiautomator dump "$UI_DUMP" >/dev/null 2>&1 \
	|| fail "fresh UI Automator capture did not complete within ${COMMAND_TIMEOUT}s"

# Recheck ownership before the only cleanup operation. If the serial changed,
# leave the harmless temporary file on the original device rather than touch a
# replacement device.
actual_avd="$(adb_health shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r' || true)"
[ "$actual_avd" = "$EXPECTED_AVD" ] \
	|| fail "serial identity changed after the UI probe to '${actual_avd:-unknown}'"
adb_health shell rm -f "$UI_DUMP" >/dev/null 2>&1 \
	|| fail "could not remove the exact temporary UI capture"

printf 'project Android health passed: %s (%s); framework services and UI automation responsive\n' \
	"$EXPECTED_AVD" "$SERIAL"
