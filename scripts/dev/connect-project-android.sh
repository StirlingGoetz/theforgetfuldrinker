#!/usr/bin/env bash
# Validate project 015's assigned host AVD before establishing its Metro reverse.
# This script deliberately has no global adb server lifecycle command.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

readonly ADB_SOCKET="tcp:host.docker.internal:5037"
readonly PROJECT_AVD="Pixel_9_Pro_XL_015"
readonly ADB_PROBE="$SCRIPT_DIR/check-local-project-adb.py"
readonly DEVICE_METRO_PORT="8081"
readonly HOST_METRO_PORT="8015"

fail() {
  printf 'project Android connection refused: %s\n' "$*" >&2
  exit 1
}

command -v adb >/dev/null 2>&1 || fail "adb client is unavailable"
command -v curl >/dev/null 2>&1 || fail "curl is unavailable for the Metro readiness probe"
command -v python3 >/dev/null 2>&1 || fail "python3 is unavailable for the AVD placement probe"

if [ -n "${PROJECT_ANDROID_SERIAL:-}" ]; then
  PROJECT_SERIAL="$PROJECT_ANDROID_SERIAL"
else
  socket_host="${ADB_SOCKET#tcp:}"
  socket_host="${socket_host%%:*}"
  socket_port="${ADB_SOCKET##*:}"
  if ! PROJECT_SERIAL="$(python3 "$ADB_PROBE" --resolve "$PROJECT_AVD" \
    --host "$socket_host" --port "$socket_port")"; then
    fail "assigned AVD $PROJECT_AVD has no resolved emulator placement (check Android Studio)"
  fi
fi

adb_project() {
  ADB_SERVER_SOCKET="$ADB_SOCKET" timeout 30 adb -s "$PROJECT_SERIAL" "$@"
}

state="$(adb_project get-state 2>/dev/null || true)"
[ "$state" = "device" ] \
  || fail "assigned serial $PROJECT_SERIAL is absent or not ready (state: ${state:-missing})"

if ! actual_avd="$(adb_project shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')"; then
  fail "could not query the AVD identity for $PROJECT_SERIAL"
fi
[ "$actual_avd" = "$PROJECT_AVD" ] \
  || fail "serial $PROJECT_SERIAL belongs to '${actual_avd:-unknown}', expected '$PROJECT_AVD'"

if ! actual_avd="$(adb_project shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')"; then
  fail "lost the assigned AVD while preparing its Metro reverse"
fi
[ "$actual_avd" = "$PROJECT_AVD" ] \
  || fail "serial $PROJECT_SERIAL changed to '${actual_avd:-unknown}' before Metro setup; refusing mutation"

metro_status="$(curl --fail --silent --show-error --max-time 5 \
  "http://host.docker.internal:$HOST_METRO_PORT/status" 2>/dev/null || true)"
[ "$metro_status" = "packager-status:running" ] \
  || fail "Metro is not reachable through host port $HOST_METRO_PORT"

adb_project reverse "tcp:$DEVICE_METRO_PORT" "tcp:$HOST_METRO_PORT" >/dev/null \
  || fail "could not establish tcp:$DEVICE_METRO_PORT -> tcp:$HOST_METRO_PORT"

reverse_list="$(adb_project reverse --list 2>/dev/null || true)"
printf '%s\n' "$reverse_list" | awk -v local="tcp:$DEVICE_METRO_PORT" -v remote="tcp:$HOST_METRO_PORT" \
  '$2 == local && $3 == remote { found = 1 } END { exit !found }' \
  || fail "ADB did not report tcp:$DEVICE_METRO_PORT -> tcp:$HOST_METRO_PORT after setup"

printf 'project Android connection ready: %s (%s), device tcp:%s -> host tcp:%s\n' \
  "$PROJECT_AVD" "$PROJECT_SERIAL" "$DEVICE_METRO_PORT" "$HOST_METRO_PORT"
