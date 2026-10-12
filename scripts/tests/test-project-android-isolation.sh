#!/usr/bin/env bash
# Deterministic contract test for project 015 ADB ownership and Metro routing.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="project 015 Android isolation"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
REAL_PYTHON="$(command -v python3)"
export REAL_PYTHON

tmp="$(mktemp -d)"
cleanup() {
  local outcome=$? pid
  local children=()
  trap - EXIT HUP INT TERM
  # These are live children of this fixture shell, including a launch
  # interrupted before PROBE_PID/RESOLVER_PID assignment.
  mapfile -t children < <(jobs -pr)
  for pid in "${children[@]}"; do
    kill -- "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  done
  rm -rf -- "$tmp"
  return "$outcome"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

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
    if [ "${FAKE_ADB_MODE:-good}" = "wait_fail" ]; then
      # Each of the runner's two retries must confirm its own emulator launch.
      expected_launches="$(grep -cF 'wait-for-device' "$FAKE_ADB_LOG")"
      for ((launch_probe = 0; launch_probe < 100; launch_probe++)); do
        recorded_launches=0
        [ ! -f "${FAKE_EMULATOR_PID_FILE:-}" ] || recorded_launches="$(wc -l <"$FAKE_EMULATOR_PID_FILE")"
        [ "$recorded_launches" -lt "$expected_launches" ] || exit 1
        sleep 0.05
      done
      echo "fake ADB wait failed before a confirmed emulator launch" >&2
      exit 2
    fi
    ;;
  shell)
    if [ "${2:-}" = "getprop" ] && [ "${3:-}" = "ro.boot.qemu.avd_name" ]; then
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
    elif [ "${2:-}" = "pm" ] && [ "${3:-}" = "clear" ]; then
      [ -z "${FAKE_APP_STATE_FILE:-}" ] || printf '%s' normalized >"$FAKE_APP_STATE_FILE"
      echo Success
    elif [[ "$*" == *"if [ -f shared_prefs/"* ]]; then
      echo __FD_PREFS_MISSING__
    elif [[ "$*" == *"cat shared_prefs/"*".tmp."* ]] || [[ "$*" == *"cat shared_prefs/"*"_preferences.xml"* ]]; then
      printf '%s\n' '<?xml version="1.0"?><map><string name="debug_http_host">localhost:8081</string></map>'
    elif [[ "$*" == *"resolve-activity --brief"* ]]; then
      echo com.forgetfuldrinker/.MainActivity
    elif [[ "$*" == *"settings get global airplane_mode_on"* ]]; then
      echo 1
    elif [[ "$*" == *"cat /sdcard/forgetfuldrinker-paint-"* ]]; then
      printf '%s\n' '<hierarchy><node text="What kind of spirit?"/><node text="not found"/></hierarchy>'
    else
      :
    fi
    ;;
  install) : ;;
  logcat)
    if [ "${2:-}" = "-d" ]; then
      printf '%s\n' 'ActivityTaskManager: Displayed com.forgetfuldrinker/.MainActivity: +123ms'
    fi
    :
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

cat >"$tmp/curl" <<'FAKECURL'
#!/usr/bin/env bash
[ "${FAKE_CURL_MODE:-good}" = "good" ] || exit 7
printf 'packager-status:running'
FAKECURL
chmod +x "$tmp/curl"

cat >"$tmp/python3" <<'FAKEPYTHON'
#!/usr/bin/env bash
printf '%s\n' "$*" >>"${FAKE_PYTHON_LOG:-/dev/null}"
if [[ "$*" == *"check-local-project-adb.py"* ]]; then
  if [[ "$*" == *"--resolve "* ]]; then
    if [ "${FAKE_LOCAL_AVD:-Pixel_9_Pro_XL_015}" != "Pixel_9_Pro_XL_015" ]; then
      echo "local Maestro ADB ownership check failed: no emulator placement resolves for 'Pixel_9_Pro_XL_015' (emulator-5554 reports AVD '${FAKE_LOCAL_AVD}')" >&2
      exit 1
    fi
    printf '%s\n' emulator-5554
    exit 0
  fi
  [[ "$*" == *"--host 127.0.0.1 --port 5037"* ]] || exit 97
  if [ "${FAKE_LOCAL_AVD:-Pixel_9_Pro_XL_015}" != "Pixel_9_Pro_XL_015" ]; then
    echo "local Maestro ADB ownership check failed: emulator-5554 reports AVD '${FAKE_LOCAL_AVD}'; expected 'Pixel_9_Pro_XL_015'" >&2
    exit 1
  fi
  exit 0
fi
exec "$REAL_PYTHON" "$@"
FAKEPYTHON
chmod +x "$tmp/python3"

run_connector() {
  : >"$tmp/identity-count"
  FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE="$1" FAKE_CURL_MODE="${2:-good}" PATH="$tmp:$PATH" \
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
  grep -qF -- '-s emulator-5556' "$tmp/adb.log" \
    && FAILURES+=("connector targeted the modeled foreign AVD emulator-5556")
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

: >"$tmp/adb.log"
if bad_out="$(run_connector good fail)"; then
  FAILURES+=("missing Metro readiness case unexpectedly passed: $bad_out")
fi
grep -qF ' reverse ' "$tmp/adb.log" \
  && FAILURES+=("connector changed reverse mappings while Metro was unavailable")

# A serial recycled after the initial precondition must be rejected immediately
# before either native runner can install, force-stop, change settings, or launch.
: >"$tmp/fake.apk"
cat >"$tmp/sqlite3" <<'FAKESQLITE'
#!/usr/bin/env bash
exit 1
FAKESQLITE
cat >"$tmp/maestro" <<'FAKEMAESTRO'
#!/usr/bin/env bash
echo 'fake Maestro flow completed'
exit 0
FAKEMAESTRO
cat >"$tmp/sleep" <<'FAKESLEEP'
#!/usr/bin/env bash
exit 0
FAKESLEEP
chmod +x "$tmp/sqlite3" "$tmp/maestro" "$tmp/sleep"

cat >"$tmp/fake-adb-server.py" <<'FAKEADBSERVER'
#!/usr/bin/env python3
import socket
import sys

avd, probe_count, port_file = sys.argv[1], int(sys.argv[2]), sys.argv[3]

def exact(channel, size):
    chunks = []
    while size:
        chunk = channel.recv(size)
        if not chunk:
            raise RuntimeError("probe client closed early")
        chunks.append(chunk)
        size -= len(chunk)
    return b"".join(chunks)

def request(channel):
    size = int(exact(channel, 4), 16)
    return exact(channel, size).decode()

with socket.socket() as server:
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", 0))
    server.listen()
    with open(port_file, "w", encoding="utf-8") as handle:
        handle.write(str(server.getsockname()[1]))
    for _ in range(probe_count):
        with server.accept()[0] as channel:
            assert request(channel) == "host:devices-l"
            payload = b"emulator-5554\tdevice product:sdk model:project015\n"
            channel.sendall(b"OKAY" + f"{len(payload):04x}".encode() + payload)
        with server.accept()[0] as channel:
            assert request(channel) == "host:transport:emulator-5554"
            channel.sendall(b"OKAY")
            assert request(channel) == "shell:getprop ro.boot.qemu.avd_name"
            channel.sendall(b"OKAY" + avd.encode() + b"\n")
FAKEADBSERVER

start_local_probe() {
  local avd="$1" count="${2:-1}" attempt=0
  rm -f "$tmp/probe.port" "$tmp/probe.err"
  "$REAL_PYTHON" "$tmp/fake-adb-server.py" "$avd" "$count" "$tmp/probe.port" 2>"$tmp/probe.err" &
  PROBE_PID=$!
  while [ ! -s "$tmp/probe.port" ] && [ "$attempt" -lt 100 ]; do
    /bin/sleep 0.01
    attempt=$((attempt + 1))
  done
  [ -s "$tmp/probe.port" ] || return 1
  PROBE_PORT="$(cat "$tmp/probe.port")"
}

finish_local_probe() {
  wait "$PROBE_PID"
}

# Exercise the real parser against controlled raw-ADB servers. Production call
# sites remain pinned to Maestro's fixed 127.0.0.1:5037 endpoint.
start_local_probe Pixel_9_Pro_XL_015 || FAILURES+=("could not start the correct raw-ADB parser fixture")
"$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --host 127.0.0.1 --port "$PROBE_PORT" \
  || FAILURES+=("raw-ADB ownership helper rejected the correct AVD fixture")
finish_local_probe || FAILURES+=("correct raw-ADB parser fixture did not complete")

start_local_probe Pixel_9_Pro_XL_010 || FAILURES+=("could not start the foreign raw-ADB parser fixture")
helper_out="$("$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --host 127.0.0.1 --port "$PROBE_PORT" 2>&1)" && \
  FAILURES+=("raw-ADB ownership helper accepted a foreign AVD fixture")
finish_local_probe || FAILURES+=("foreign raw-ADB parser fixture did not complete")
printf '%s' "$helper_out" | grep -qF "reports AVD 'Pixel_9_Pro_XL_010'" \
  || FAILURES+=("raw-ADB ownership helper did not name the foreign fixture: $helper_out")

# Dynamic placement resolution (founder-ruled 2026-09-21): the parser resolves the
# owned AVD's current serial from a coexisting raw-ADB devices listing — placement is
# dynamic, ownership stays by AVD name, and zero or ambiguous placements fail closed.
cat >"$tmp/fake-adb-resolver.py" <<'FAKERESOLVER'
#!/usr/bin/env python3
import socket
import sys

assignments, port_file = sys.argv[1], sys.argv[2]  # "serial=avd,serial=avd" in listing order

def exact(channel, size):
    chunks = []
    while size:
        chunk = channel.recv(size)
        if not chunk:
            raise RuntimeError("resolve client closed early")
        chunks.append(chunk)
        size -= len(chunk)
    return b"".join(chunks)

def request(channel):
    size = int(exact(channel, 4), 16)
    return exact(channel, size).decode()

pairs = [pair.split("=", 1) for pair in assignments.split(",")]
payload = "\n".join(f"{serial}\tdevice product:sdk model:project015" for serial, _ in pairs).encode() + b"\n"

with socket.socket() as server:
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind(("127.0.0.1", 0))
    server.listen()
    with open(port_file, "w", encoding="utf-8") as handle:
        handle.write(str(server.getsockname()[1]))
    with server.accept()[0] as channel:
        assert request(channel) == "host:devices-l"
        channel.sendall(b"OKAY" + f"{len(payload):04x}".encode() + payload)
    for serial, avd in pairs:
        with server.accept()[0] as channel:
            assert request(channel) == f"host:transport:{serial}"
            channel.sendall(b"OKAY")
            assert request(channel) == "shell:getprop ro.boot.qemu.avd_name"
            channel.sendall(b"OKAY" + avd.encode() + b"\n")
FAKERESOLVER

start_resolver() {
  rm -f "$tmp/resolver.port"
  "$REAL_PYTHON" "$tmp/fake-adb-resolver.py" "$1" "$tmp/resolver.port" 2>"$tmp/resolver.err" &
  RESOLVER_PID=$!
  attempt=0
  while [ ! -s "$tmp/resolver.port" ] && [ "$attempt" -lt 100 ]; do
    /bin/sleep 0.01
    attempt=$((attempt + 1))
  done
  [ -s "$tmp/resolver.port" ] || return 1
  RESOLVER_PORT="$(cat "$tmp/resolver.port")"
}

finish_resolver() {
  wait "$RESOLVER_PID"
}

start_resolver "emulator-5554=Pixel_9_Pro_XL_015,emulator-5556=Pixel_9_Pro_XL_010" \
  || FAILURES+=("could not start the coexisting placement resolver fixture")
resolved_serial="$("$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --resolve Pixel_9_Pro_XL_015 \
  --host 127.0.0.1 --port "$RESOLVER_PORT")" \
  || FAILURES+=("placement resolver rejected the coexisting correct-AVD fixture")
[ "$resolved_serial" = "emulator-5554" ] \
  || FAILURES+=("placement resolver did not resolve the owned AVD to its current serial: $resolved_serial")
finish_resolver || FAILURES+=("coexisting placement resolver fixture did not complete")

start_resolver "emulator-5554=Pixel_9_Pro_XL_010,emulator-5556=Pixel_9_Pro_XL_015" \
  || FAILURES+=("could not start the moved-placement resolver fixture")
resolved_serial="$("$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --resolve Pixel_9_Pro_XL_015 \
  --host 127.0.0.1 --port "$RESOLVER_PORT")" \
  || FAILURES+=("placement resolver rejected the moved correct-AVD placement")
[ "$resolved_serial" = "emulator-5556" ] \
  || FAILURES+=("placement resolver did not follow the owned AVD's moved serial: $resolved_serial")
finish_resolver || FAILURES+=("moved-placement resolver fixture did not complete")

start_resolver "emulator-5554=Pixel_9_Pro_XL_010,emulator-5556=Pixel_9_Pro_XL_011" \
  || FAILURES+=("could not start the foreign-only placement resolver fixture")
resolver_out="$("$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --resolve Pixel_9_Pro_XL_015 \
  --host 127.0.0.1 --port "$RESOLVER_PORT" 2>&1)" \
  && FAILURES+=("placement resolver accepted a foreign-only coexistence")
printf '%s' "$resolver_out" | grep -qF "reports AVD 'Pixel_9_Pro_XL_010'" \
  || FAILURES+=("placement resolver did not name the observed foreign AVD: $resolver_out")
finish_resolver || FAILURES+=("foreign-only placement resolver fixture did not complete")

start_resolver "emulator-5554=Pixel_9_Pro_XL_015,emulator-5556=Pixel_9_Pro_XL_015" \
  || FAILURES+=("could not start the ambiguous placement resolver fixture")
resolver_out="$("$REAL_PYTHON" "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --resolve Pixel_9_Pro_XL_015 \
  --host 127.0.0.1 --port "$RESOLVER_PORT" 2>&1)" \
  && FAILURES+=("placement resolver accepted an ambiguous placement")
printf '%s' "$resolver_out" | grep -qF "ambiguous emulator placement" \
  || FAILURES+=("placement resolver did not fail closed on ambiguity: $resolver_out")
finish_resolver || FAILURES+=("ambiguous placement resolver fixture did not complete")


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

# The shell runner's executable selection contract is one C1 arm for local
# smoke and the unchanged C1/C2/C3 set by default. A missing APK stops both
# after selection and before any arm mutation, keeping this test hermetic.
run_shell_selection() {
  : >"$tmp/adb.log"
  : >"$tmp/identity-count"
  FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=good \
    PATH="$tmp:$PATH" SHELL_COLD_OPEN_APK="$tmp/missing.apk" SHELL_COLD_OPEN_MAESTRO="$tmp/maestro" \
    bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" "$@" 2>&1 || true
}

default_selection="$(run_shell_selection)"
printf '%s' "$default_selection" | grep -qF 'selected-arms=3 mode=full' \
  || FAILURES+=("shell cold-start default does not select exactly C1/C2/C3")
smoke_selection="$(run_shell_selection --smoke-only)"
printf '%s' "$smoke_selection" | grep -qF 'selected-arms=1 mode=smoke-only' \
  || FAILURES+=("shell cold-start --smoke-only does not select exactly C1")
rg -n '(^| )install( |$)|force-stop|settings (put|delete)| am (start|broadcast)| reverse tcp:' "$tmp/adb.log" >/dev/null \
  && FAILURES+=("shell cold-start selection probe mutated a device before prerequisites held")

# Execute both selector modes against the deterministic fake device. This
# proves the selected function set reaches matching authoritative counters and
# exercises fresh-preference write/chmod/atomic-move quoting in smoke mode.
run_shell_execution() {
  local state="$1" output rc=0
  shift
  : >"$tmp/adb.log"
  : >"$tmp/identity-count"
  : >"$tmp/python.log"
  printf '%s' "$state" >"$tmp/app-state"
  output="$(FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=good \
    FAKE_APP_STATE_FILE="$tmp/app-state" FAKE_PYTHON_LOG="$tmp/python.log" PATH="$tmp:$PATH" \
    SHELL_COLD_OPEN_APK="$tmp/fake.apk" SHELL_COLD_OPEN_MAESTRO="$tmp/maestro" \
    bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" "$@" 2>&1)" || rc=$?
  printf '%s\n' "$output"
  return "$rc"
}

smoke_execution="$(run_shell_execution fresh --smoke-only)"
printf '%s' "$smoke_execution" | grep -qF 'attempted=1 failed=0' \
  || FAILURES+=("shell cold-start --smoke-only did not execute exactly one green arm: $(printf '%s' "$smoke_execution" | tail -8)")
[ "$(cat "$tmp/app-state")" = normalized ] \
  || FAILURES+=("fresh app state was not normalized before the local measured launch")
grep -qE 'base64 -d > shared_prefs/.+\.tmp\.[0-9]+' "$tmp/adb.log" \
  || FAILURES+=("fresh-AVD Metro preference did not use a temporary device file")
grep -qE 'chmod 600 shared_prefs/.+\.tmp\.[0-9]+' "$tmp/adb.log" \
  || FAILURES+=("fresh-AVD Metro preference temporary file was not secured")
grep -qE 'mv shared_prefs/.+\.tmp\.[0-9]+ shared_prefs/.+_preferences\.xml' "$tmp/adb.log" \
  || FAILURES+=("fresh-AVD Metro preference was not committed by atomic rename")

draft_execution="$(run_shell_execution draft --smoke-only)"
printf '%s' "$draft_execution" | grep -qF 'attempted=1 failed=0' \
  || FAILURES+=("shell cold-start did not normalize a planted draft state: $(printf '%s' "$draft_execution" | tail -8)")
[ "$(cat "$tmp/app-state")" = normalized ] \
  || FAILURES+=("planted draft state was not cleared before the local measured launch")
grep -qF 'shell pm clear com.forgetfuldrinker' "$tmp/adb.log" \
  || FAILURES+=("local smoke did not clear app data after proving device ownership")

full_execution="$(run_shell_execution normalized)"
printf '%s' "$full_execution" | grep -qF 'attempted=3 failed=0' \
  || FAILURES+=("shell cold-start default did not execute exactly three green arms: $(printf '%s' "$full_execution" | tail -8)")
rg -n 'debug_http_host|_preferences\.xml' "$tmp/adb.log" >/dev/null \
  && FAILURES+=("full shell arms unexpectedly rewrote local debug-Metro preferences")

# The capped local selector owns two independent identity gates. A correct local
# Maestro bridge must reach the remote connector and reject a recycled identity
# there for that exact reason.
: >"$tmp/adb.log"
: >"$tmp/identity-count"
: >"$tmp/python.log"
wrapper_out="$(FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=recycle \
  FAKE_PYTHON_LOG="$tmp/python.log" FAKE_LOCAL_AVD=Pixel_9_Pro_XL_015 \
  PROJECT_ADB_BRIDGE_HOST=203.0.113.1 PROJECT_ADB_BRIDGE_PORT=1 PATH="$tmp:$PATH" \
  bash "$REPO_ROOT/scripts/dev/test-e2e.sh" smoke 2>&1)" && \
  FAILURES+=("local smoke wrapper unexpectedly passed after assigned-serial identity changed")
printf '%s' "$wrapper_out" | grep -qF "changed to 'Pixel_9_Pro_XL_010' before Metro setup" \
  || FAILURES+=("recycled-identity test did not fail on the remote connector's exact AVD check: $wrapper_out")
grep -qF 'shell getprop ro.boot.qemu.avd_name' "$tmp/adb.log" \
  || FAILURES+=("recycled-identity wrapper test did not reach the remote connector")
grep -qF -- '--host 127.0.0.1 --port 5037' "$tmp/python.log" \
  || FAILURES+=("production wrapper redirected its ownership proof away from Maestro's fixed endpoint")
rg -n '(^| )install( |$)|force-stop|settings (put|delete)| am (start|broadcast)| reverse tcp:' "$tmp/adb.log" >/dev/null \
  && FAILURES+=("local smoke wrapper mutated a device after the assigned serial changed identity")

# A divergent loopback bridge is rejected before the correct remote endpoint is
# queried, so Maestro can never mutate a foreign emulator that recycled -5554.
: >"$tmp/adb.log"
: >"$tmp/identity-count"
: >"$tmp/python.log"
wrapper_out="$(FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=good \
  FAKE_PYTHON_LOG="$tmp/python.log" FAKE_LOCAL_AVD=Pixel_9_Pro_XL_010 \
  PROJECT_ADB_BRIDGE_HOST=203.0.113.1 PROJECT_ADB_BRIDGE_PORT=1 PATH="$tmp:$PATH" \
  bash "$REPO_ROOT/scripts/dev/test-e2e.sh" smoke 2>&1)" && \
  FAILURES+=("local smoke wrapper accepted a foreign AVD through Maestro's bridge")
printf '%s' "$wrapper_out" | grep -qF "reports AVD 'Pixel_9_Pro_XL_010'" \
  || FAILURES+=("divergent local bridge did not report the exact foreign AVD: $wrapper_out")
[ ! -s "$tmp/adb.log" ] \
  || FAILURES+=("remote connector ran after the local Maestro bridge exposed a foreign AVD")
grep -qF -- '--host 127.0.0.1 --port 5037' "$tmp/python.log" \
  || FAILURES+=("foreign-bridge test did not exercise the fixed production endpoint arguments")

# A package override is rejected before even the first device query; local
# normalization can erase data only for the fixed application under test.
: >"$tmp/adb.log"
: >"$tmp/identity-count"
: >"$tmp/python.log"
package_out="$(FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 FAKE_ADB_MODE=good \
  FAKE_PYTHON_LOG="$tmp/python.log" PATH="$tmp:$PATH" SHELL_COLD_OPEN_PKG=com.example.foreign \
  SHELL_COLD_OPEN_APK="$tmp/fake.apk" SHELL_COLD_OPEN_MAESTRO="$tmp/maestro" \
  bash "$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh" --smoke-only 2>&1)" && \
  FAILURES+=("local smoke runner accepted a foreign package override")
printf '%s' "$package_out" | grep -qF 'local smoke package must be com.forgetfuldrinker' \
  || FAILURES+=("foreign package override did not produce the named rejection: $package_out")
[ ! -s "$tmp/adb.log" ] || FAILURES+=("foreign package override reached a device operation")
[ ! -s "$tmp/python.log" ] || FAILURES+=("foreign package override reached the Maestro ownership probe")
: >"$tmp/adb.log"
: >"$tmp/python.log"
wrapper_package_out="$(FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" FAKE_REQUIRE_SOCKET=1 \
  FAKE_ADB_MODE=good FAKE_PYTHON_LOG="$tmp/python.log" PATH="$tmp:$PATH" \
  SHELL_COLD_OPEN_PKG=com.example.foreign bash "$REPO_ROOT/scripts/dev/test-e2e.sh" smoke 2>&1)" && \
  FAILURES+=("local smoke wrapper accepted a foreign package override")
printf '%s' "$wrapper_package_out" | grep -qF 'local smoke package must be com.forgetfuldrinker' \
  || FAILURES+=("wrapper did not name the foreign package rejection: $wrapper_package_out")
[ ! -s "$tmp/adb.log" ] || FAILURES+=("wrapper foreign package override reached a device operation")
[ ! -s "$tmp/python.log" ] || FAILURES+=("wrapper foreign package override reached the Maestro ownership probe")

smoke_case="$(sed -n '/^[[:space:]]*smoke)/,/;;/p' "$REPO_ROOT/scripts/dev/test-e2e.sh")"
printf '%s' "$smoke_case" | grep -qF 'connect-project-android.sh' \
  || FAILURES+=("local smoke wrapper does not run the Project 015 connector")
printf '%s' "$smoke_case" | grep -qF 'run-shell-cold-start-arms.sh" --smoke-only' \
  || FAILURES+=("local smoke wrapper does not route to the host-safe C1 selector")
printf '%s' "$smoke_case" | grep -qF 'run-android-smoke.sh' \
  && FAILURES+=("local smoke wrapper routes through the CI-owned emulator lifecycle")
android_smoke_case="$(sed -n '/^[[:space:]]*android-smoke)/,/;;/p' "$REPO_ROOT/scripts/dev/test-e2e.sh")"
printf '%s' "$android_smoke_case" | grep -qF 'run-android-smoke.sh' \
  || FAILURES+=("explicit android-smoke selector no longer routes to the CI-owned runner")
grep -qF '"${RUNNER[@]}"' "$REPO_ROOT/scripts/dev/test-e2e.sh" \
  || FAILURES+=("E2E wrapper does not execute runner arguments through an argv array")

# A wiped AVD has no retained React Native developer preference and otherwise
# defaults an Android emulator to 10.0.2.2. The host-safe runner must seed and
# verify localhost:8081 after install so the owned reverse is actually used.
shell_runner="$REPO_ROOT/scripts/e2e/run-shell-cold-start-arms.sh"
grep -qF 'METRO_HOST="localhost:8081"' "$shell_runner" \
  || FAILURES+=("shell cold-start runner does not pin the fresh-AVD Metro host")
grep -qF 'name=\"debug_http_host\"' "$shell_runner" \
  || FAILURES+=("shell cold-start runner does not write React Native's debug host preference")
grep -qF 'configure_debug_server_host "$label" || return 1' "$shell_runner" \
  || FAILURES+=("shell cold-start runner does not fail closed when fresh-AVD Metro setup fails")
grep -qF 'mv "$tmp_prefs" "$DEV_PREFS"' "$shell_runner" \
  || FAILURES+=("shell cold-start runner does not atomically commit the Metro preference")
grep -qF 'if [ "$SMOKE_ONLY" -eq 1 ]; then' "$shell_runner" \
  || FAILURES+=("app-scoped Metro preference is not limited to the local smoke mode")
grep -qF 'project_metro_route_ok' "$shell_runner" \
  || FAILURES+=("local shell runner does not revalidate the Project 015 Metro reverse")
grep -qF 'require_local_maestro_ownership "$label" || return 1' "$shell_runner" \
  || FAILURES+=("local shell runner does not revalidate Maestro's exact AVD before invocation")
rg -n 'PROJECT_ADB_BRIDGE_(HOST|PORT)' "$REPO_ROOT/scripts/dev/test-e2e.sh" "$shell_runner" >/dev/null \
  && FAILURES+=("production smoke can redirect its ownership proof away from Maestro's fixed endpoint")
grep -qF 'shell pm clear "$PKG"' "$shell_runner" \
  || FAILURES+=("local shell runner does not normalize reusable app state")
grep -qF 'for arm in "${SELECTED_ARMS[@]}"' "$shell_runner" \
  || FAILURES+=("shell cold-start runner does not execute the selected arm array")
install_line="$(grep -n 'install -r' "$shell_runner" | head -1 | cut -d: -f1)"
metro_line="$(grep -n 'configure_debug_server_host "\$label"' "$shell_runner" | tail -1 | cut -d: -f1)"
launch_line="$(grep -n 'am start -n' "$shell_runner" | head -1 | cut -d: -f1)"
[ -n "$install_line" ] && [ -n "$metro_line" ] && [ -n "$launch_line" ] \
  && [ "$install_line" -lt "$metro_line" ] && [ "$metro_line" -lt "$launch_line" ] \
  || FAILURES+=("fresh-AVD Metro preference is not configured between APK install and app launch")
grep -qF 'assertVisible: "What kind of spirit?"' "$REPO_ROOT/.maestro/shell-smoke.yaml" \
  || FAILURES+=("C1 shell flow does not assert the implemented log screen after navigation")
grep -qF 'assertVisible: "What kind of spirit?"' "$shell_runner" \
  || FAILURES+=("C2 shell flow does not assert the implemented log screen after navigation")
c2_route_checkpoint_contract() {
  awk '
    $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" {
      in_flow = 1
      state = "before_discard"
    }
    in_flow && $0 == "EOF" { ended = 1; exit }
    in_flow {
      if ($0 == "- tapOn: \"Discard entry\"") {
        discard_taps++
        if (state != "before_discard") errors++
        state = "await_discard_checkpoint"
      } else if ($0 == "# CHECKPOINT: catalog-after-discard") {
        if (state != "await_discard_checkpoint" || pending != "") errors++
        pending = "after_discard"
      } else if ($0 == "# CHECKPOINT: catalog-after-settings-back") {
        if (state != "await_settings_checkpoint" || pending != "") errors++
        pending = "after_settings"
      } else if ($0 == "- assertVisible: \"Your Record\"") {
        if (pending == "after_discard" && state == "await_discard_checkpoint") {
          discard_checkpoint_asserts++
          state = "await_palate"
        } else if (pending == "after_settings" && state == "await_settings_checkpoint") {
          settings_checkpoint_asserts++
          state = "done"
        } else {
          unexpected_record_asserts++
        }
        pending = ""
      } else if ($0 == "- tapOn: \"Palate\"") {
        if (state != "await_palate") errors++
        palate_taps++
        state = "await_palate_body"
      } else if ($0 == "- assertNotVisible: \"Your palate takes shape from your logged pours.\"") {
        if (state != "await_palate_body") errors++
        palate_body_asserts++
        state = "await_catalog"
      } else if ($0 == "- tapOn: \"Catalog\"") {
        if (state != "await_catalog") errors++
        catalog_taps++
        state = "await_settings"
      } else if ($0 == "- tapOn: \"Settings\"") {
        if (state != "await_settings") errors++
        settings_taps++
        state = "await_settings_body"
      } else if ($0 == "- assertVisible: \"Protect your record\"") {
        if (state != "await_settings_body") errors++
        settings_body_asserts++
        state = "in_settings"
      } else if ($0 == "- tapOn: \"Back\"") {
        if (state != "in_settings") errors++
        state = "await_settings_checkpoint"
      }
    }
    END {
      if (!ended || pending != "" || state != "done") errors++
      printf "%d:%d:%d:%d:%d:%d:%d:%d:%d:%d", discard_taps,
        discard_checkpoint_asserts, palate_taps, palate_body_asserts, catalog_taps,
        settings_taps, settings_body_asserts, settings_checkpoint_asserts,
        unexpected_record_asserts, errors
    }
  ' "$1"
}

c2_expected_route_contract="1:1:1:1:1:1:1:1:0:0"
c2_route_checkpoint_contract_result="$(c2_route_checkpoint_contract "$shell_runner")"
[ "$c2_route_checkpoint_contract_result" = "$c2_expected_route_contract" ] \
  || FAILURES+=("C2 generated flow must carry the ordered Discard return → Palate body → Catalog re-entry → Settings body → Back return chain (got $c2_route_checkpoint_contract_result, expected $c2_expected_route_contract)")

# Mutation controls: every newly bound route checkpoint is independently required,
# and swapping either assertion with its adjacent tap must be rejected. These
# controls exercise the static state machine only; they make no native claim.
for c2_deletion_case in \
  'palate-body|- assertNotVisible: "Your palate takes shape from your logged pours."' \
  'catalog-reentry|- tapOn: "Catalog"' \
  'settings-body|- assertVisible: "Protect your record"'; do
  c2_deletion_name="${c2_deletion_case%%|*}"
  c2_deletion_target="${c2_deletion_case#*|}"
  c2_deletion_mutant="$tmp/c2-delete-$c2_deletion_name-mutant.sh"
  awk -v target="$c2_deletion_target" '
    $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
    in_flow && !removed && $0 == target { removed = 1; next }
    { print }
    in_flow && $0 == "EOF" { in_flow = 0 }
  ' "$shell_runner" >"$c2_deletion_mutant"
  c2_deletion_remaining="$(awk -v target="$c2_deletion_target" '
    $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
    in_flow && $0 == target { count++ }
    in_flow && $0 == "EOF" { exit }
    END { print count + 0 }
  ' "$c2_deletion_mutant")"
  [ "$c2_deletion_remaining" -eq 0 ] \
    || FAILURES+=("C2 $c2_deletion_name deletion mutant did not delete its target")
  c2_deletion_result="$(c2_route_checkpoint_contract "$c2_deletion_mutant")"
  [ "$c2_deletion_result" != "$c2_expected_route_contract" ] \
    || FAILURES+=("C2 route state machine accepted the $c2_deletion_name deletion mutant")
done

for c2_misorder_case in \
  'catalog-before-palate-body|- assertNotVisible: "Your palate takes shape from your logged pours."|- tapOn: "Catalog"' \
  'settings-body-before-tap|- tapOn: "Settings"|- assertVisible: "Protect your record"'; do
  c2_misorder_name="${c2_misorder_case%%|*}"
  c2_misorder_pair="${c2_misorder_case#*|}"
  c2_misorder_first="${c2_misorder_pair%%|*}"
  c2_misorder_second="${c2_misorder_pair#*|}"
  c2_misorder_mutant="$tmp/c2-swap-$c2_misorder_name-mutant.sh"
  awk -v first="$c2_misorder_first" -v second="$c2_misorder_second" '
    $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
    in_flow && !swapped && $0 == first { held = $0; next }
    in_flow && held != "" && $0 == second { print; print held; held = ""; swapped = 1; next }
    { print }
    in_flow && $0 == "EOF" { in_flow = 0 }
  ' "$shell_runner" >"$c2_misorder_mutant"
  c2_misorder_shape="$(awk -v first="$c2_misorder_first" -v second="$c2_misorder_second" '
    $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
    in_flow && $0 == first { first_count++; first_line = NR }
    in_flow && $0 == second { second_count++; second_line = NR }
    in_flow && $0 == "EOF" { exit }
    END { printf "%d:%d:%d", first_count, second_count, second_line < first_line }
  ' "$c2_misorder_mutant")"
  [ "$c2_misorder_shape" = "1:1:1" ] \
    || FAILURES+=("C2 $c2_misorder_name misordering mutant was not constructed exactly once in reversed order (got $c2_misorder_shape)")
  c2_misorder_result="$(c2_route_checkpoint_contract "$c2_misorder_mutant")"
  [ "$c2_misorder_result" != "$c2_expected_route_contract" ] \
    || FAILURES+=("C2 route state machine accepted the $c2_misorder_name misordering mutant")
done

# Mutation control: duplicate the first Catalog checkpoint and remove the second.
# The retired aggregate-count tripwire still sees 1:2:2; the ordered state machine
# must reject it, proving the checkpoint binding bites independently of Maestro.
c2_duplicate_checkpoint_mutant="$tmp/c2-duplicate-checkpoint-mutant.sh"
awk '
  $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
  in_flow && $0 == "# CHECKPOINT: catalog-after-settings-back" { drop_next = 1; next }
  drop_next && $0 == "- assertVisible: \"Your Record\"" { drop_next = 0; next }
  { print }
  in_flow && !duplicated && $0 == "- assertVisible: \"Your Record\"" {
    print "# CHECKPOINT: catalog-after-discard"
    print
    duplicated = 1
  }
  in_flow && $0 == "EOF" { in_flow = 0 }
' "$shell_runner" >"$c2_duplicate_checkpoint_mutant"
c2_mutant_prior_contract="$(awk '
  $0 == "# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR" { in_flow = 1 }
  in_flow && $0 == "EOF" { exit }
  in_flow {
    if ($0 == "- tapOn: \"Discard entry\"") { discard_taps++; discarded = 1 }
    if ($0 == "- assertVisible: \"Your Record\"") {
      record_asserts++
      if (discarded) downstream_record_asserts++
    }
  }
  END { printf "%d:%d:%d", discard_taps, record_asserts, downstream_record_asserts }
' "$c2_duplicate_checkpoint_mutant")"
[ "$c2_mutant_prior_contract" = "1:2:2" ] \
  || FAILURES+=("C2 duplicate-checkpoint mutant no longer demonstrates the retired aggregate-count blind spot (got $c2_mutant_prior_contract, expected 1:2:2)")
c2_mutant_checkpoint_contract="$(c2_route_checkpoint_contract "$c2_duplicate_checkpoint_mutant")"
[ "$c2_mutant_checkpoint_contract" != "$c2_expected_route_contract" ] \
  || FAILURES+=("C2 checkpoint state machine accepted a mutant that duplicated the discard return and removed the Settings return")
rg -n 'Log a pour and pick it back up any time\.' \
  "$REPO_ROOT/.maestro/shell-smoke.yaml" "$shell_runner" >/dev/null \
  && FAILURES+=("shell runner still uses the retired log placeholder in an executable check")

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
wait_fail_status=0
(cd "$tmp/smoke-work" && FAKE_ADB_LOG="$tmp/adb.log" FAKE_ADB_ID_COUNT="$tmp/identity-count" \
  FAKE_ADB_MODE=wait_fail FAKE_EMULATOR_PID_FILE="$tmp/emulator-pids" ANDROID_HOME="$sdk" HOME="$tmp/home" \
  bash "$REPO_ROOT/scripts/e2e/run-android-smoke.sh" >"$tmp/smoke-wait-fail.log" 2>&1) || wait_fail_status=$?
[ "$wait_fail_status" -eq 1 ] || FAILURES+=("wait_fail smoke runner returned $wait_fail_status, expected 1")
grep -qF 'wait-for-device' "$tmp/adb.log" || FAILURES+=("wait_fail did not reach the intended ADB wait")
mapfile -t launched_pids <"$tmp/emulator-pids"
[ "${#launched_pids[@]}" -eq 2 ] || FAILURES+=("wait_fail did not launch one owned emulator per retry")
[ "$(grep -cF 'wait-for-device' "$tmp/adb.log")" -eq 2 ] || FAILURES+=("wait_fail did not exercise both retry waits")
[ "$(printf '%s\n' "${launched_pids[@]}" | sort -u | wc -l)" -eq 2 ] || FAILURES+=("wait_fail retry PIDs were not distinct")
for pid in "${launched_pids[@]}"; do
  [[ "$pid" =~ ^[1-9][0-9]*$ ]] || FAILURES+=("wait_fail recorded an invalid emulator PID")
  kill -0 "$pid" 2>/dev/null && FAILURES+=("CI smoke runner orphaned spawned emulator pid $pid after ADB proof failed")
done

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
