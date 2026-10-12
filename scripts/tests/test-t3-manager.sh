#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/forgetfuldrinker-t3-manager-test.XXXXXX")"
MANAGER="${TMP}/t3-server.sh"
NODE="$(readlink -f "$(command -v node)")"
FAKE="${TMP}/fake-t3.mjs"
FOREIGN="${TMP}/foreign-health.mjs"
STATE="${TMP}/state"
WORKSPACE="${TMP}/workspace"
RUNTIME="${TMP}/runtime"
MANAGED_RECORD=""
PIDS=()

cleanup() {
  local outcome=$? pid
  local children=()
  trap - EXIT HUP INT TERM
  set +e
  # The shell job table proves live child ownership, including interrupted
  # launch-to-registration gaps; never signal a stale/re-used numeric PID.
  mapfile -t children < <(jobs -pr)
  for pid in "${children[@]}"; do
    kill -- "${pid}" 2>/dev/null
    wait "${pid}" 2>/dev/null
  done
  if [[ -x "${MANAGER}" ]]; then
    # A later successful start may have replaced the first owned record.
    # Stop the current record through the same identity-checked public API.
    "${MANAGER}" stop >/dev/null 2>&1
    if [[ -n "${MANAGED_RECORD}" ]]; then
      printf '%s\n' "${MANAGED_RECORD}" >"${RUNTIME}/server.pid"
    fi
    # Public stop checks the saved original PID/start-time/executable/argv.
    "${MANAGER}" stop >/dev/null 2>&1
  fi
  rm -rf -- "${TMP}"
  return "${outcome}"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
fail() { printf 'FAIL [T3 manager]: %s\n' "$*" >&2; exit 1; }

# H1/F029 — observable readiness waits (bounded poll, never a fixed sleep):
# one elapsed second was never evidence that the owned child exec'd or the
# owned listener bound. Each helper polls its OWNED child's exact observable
# condition under one bounded deadline and fails explicitly (naming the
# observed state) on timeout — the trap still cleans only test-owned PIDs.
wait_for_cmdline() { # <pid> <executable> <complete argv...> — final exec identity
  local pid="$1" executable="$2" i j observed_exe="" matches
  shift 2
  local expected_argv=("$@") observed_argv=()
  for ((i = 0; i < 100; i++)); do
    observed_exe="$(readlink -f "/proc/${pid}/exe" 2>/dev/null || true)"
    observed_argv=()
    if [[ "${observed_exe}" == "${executable}" ]] &&
      mapfile -d '' -t observed_argv <"/proc/${pid}/cmdline" 2>/dev/null &&
      [[ "${#observed_argv[@]}" == "${#expected_argv[@]}" ]]; then
      matches=true
      for ((j = 0; j < ${#expected_argv[@]}; j++)); do
        if [[ "${observed_argv[j]}" != "${expected_argv[j]}" ]]; then matches=false; break; fi
      done
      if ${matches}; then return 0; fi
    fi
    sleep 0.1
  done
  fail "owned child (pid ${pid}) never reached executable ${executable} and complete argv within the 10s readiness budget (last executable: ${observed_exe:-unreadable})"
}
wait_for_port() { # <port> — until 127.0.0.1:<port> accepts a TCP connection
  local port="$1" i
  for ((i = 0; i < 100; i++)); do
    if (exec 3<>"/dev/tcp/127.0.0.1/${port}") 2>/dev/null; then
      return 0
    fi
    sleep 0.1
  done
  fail "owned listener on 127.0.0.1:${port} never became ready within the 10s readiness budget"
}

PORT="$(python3 - <<'PY'
import socket
s = socket.socket()
s.bind(('127.0.0.1', 0))
print(s.getsockname()[1])
s.close()
PY
)"
mkdir -p "${STATE}/userdata" "${WORKSPACE}" "${RUNTIME}"
printf '%s\n' 'test-environment' >"${STATE}/userdata/environment-id"

cat >"${FAKE}" <<'NODE'
import http from 'node:http';
if (process.argv[2] === '--version') {
  console.log('t3 v0.0.44');
  process.exit(0);
}
const args = process.argv.slice(2);
if (args[0] !== 'start') process.exit(2);
if (process.env.FAKE_HANG === '1') {
  setInterval(() => {}, 1000);
} else {
  const port = Number(args[args.indexOf('--port') + 1]);
  const environmentId = process.env.FAKE_EMPTY_ID === '1' ? '' : 'test-environment';
  http.createServer((request, response) => {
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({environmentId, serverVersion: '0.0.44'}));
  }).listen(port, '0.0.0.0', () => console.log('fixture-service-ready'));
}
NODE
cat >"${FOREIGN}" <<'NODE'
import http from 'node:http';
const port = Number(process.argv[2]);
http.createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({environmentId: 'test-environment', serverVersion: '0.0.44'}));
}).listen(port, '0.0.0.0');
NODE

sed \
  -e "s|^readonly NODE_BIN=.*|readonly NODE_BIN=\"${NODE}\"|" \
  -e "s|^readonly T3_ENTRYPOINT=.*|readonly T3_ENTRYPOINT=\"${FAKE}\"|" \
  -e "s|^readonly T3_PORT=.*|readonly T3_PORT=\"${PORT}\"|" \
  -e "s|^readonly T3_STATE_DIR=.*|readonly T3_STATE_DIR=\"${STATE}\"|" \
  -e "s|^readonly WORKSPACE_DIR=.*|readonly WORKSPACE_DIR=\"${WORKSPACE}\"|" \
  -e "s|^readonly RUNTIME_DIR=.*|readonly RUNTIME_DIR=\"${RUNTIME}\"|" \
  -e 's/seq 1 30/seq 1 5/' \
  "${ROOT}/.devcontainer/t3-server.sh" >"${MANAGER}"
chmod 0700 "${MANAGER}"
manager() { "${MANAGER}" "$@"; }
record() { cat "${RUNTIME}/server.pid"; }

: >"${STATE}/userdata/environment-id"
if FAKE_EMPTY_ID=1 manager start >"${TMP}/empty-environment.out" 2>&1; then fail 'empty environment identity was accepted'; fi
printf '%s\n' 'test-environment' >"${STATE}/userdata/environment-id"

expected=(
  "${NODE}" "${FAKE}" start "${WORKSPACE}" --mode web --host 0.0.0.0
  --port "${PORT}" --base-dir "${STATE}" --no-browser --auto-bootstrap-project-from-cwd
)

manager start >/dev/null
MANAGED_RECORD="$(record)"
first="${MANAGED_RECORD}"
T3CODE_TELEMETRY_ENABLED=false FAKE_HANG=1 setsid "${NODE}" "${FAKE}" start "${WORKSPACE}" --mode web --host 0.0.0.0 --port "${PORT}" --base-dir "${STATE}" --no-browser --auto-bootstrap-project-from-cwd >/dev/null 2>&1 &
duplicate_pid=$!
PIDS+=("${duplicate_pid}")
wait_for_cmdline "${duplicate_pid}" "${NODE}" "${expected[@]}"
if manager status >"${TMP}/duplicate.out" 2>&1; then fail 'duplicate exact process was accepted'; fi
kill -- "-${duplicate_pid}"
wait "${duplicate_pid}" 2>/dev/null || true
PIDS=()
manager status >/dev/null
manager start >/dev/null
[[ "$(record)" == "${first}" ]] || fail 'repeated start changed the managed PID'
manager start >/dev/null & first_start=$!
manager start >/dev/null & second_start=$!
wait "${first_start}"
wait "${second_start}"
[[ "$(record)" == "${first}" ]] || fail 'concurrent starts created another server'
manager stop >/dev/null
manager stop >/dev/null

python3 -m http.server "${PORT}" --bind 127.0.0.1 >"${TMP}/foreign.log" 2>&1 &
foreign_pid=$!
PIDS+=("${foreign_pid}")
wait_for_port "${PORT}"
if manager start >"${TMP}/collision.out" 2>&1; then fail 'foreign listener was accepted'; fi
kill -0 "${foreign_pid}" || fail 'foreign listener was killed'
kill "${foreign_pid}"
wait "${foreign_pid}" 2>/dev/null || true
PIDS=()

setsid /usr/bin/yes stale-foreign > /dev/null & stale_pid=$!
PIDS+=("${stale_pid}")
stale_start="$(awk '{print $22}' "/proc/${stale_pid}/stat")"
printf '%s %s\n' "${stale_pid}" "${stale_start}" >"${RUNTIME}/server.pid"
manager start >/dev/null
kill -0 "${stale_pid}" || fail 'stale foreign PID record was signaled'
manager stop >/dev/null
kill "${stale_pid}"
wait "${stale_pid}" 2>/dev/null || true
PIDS=()

T3CODE_TELEMETRY_ENABLED=true FAKE_HANG=1 setsid "${expected[@]}" >"${TMP}/telemetry-enabled.log" 2>&1 &
telemetry_pid=$!
PIDS+=("${telemetry_pid}")
wait_for_cmdline "${telemetry_pid}" "${NODE}" "${expected[@]}"
manager start >/dev/null
kill -0 "${telemetry_pid}" || fail 'telemetry-enabled foreign process was signaled'
manager stop >/dev/null
kill -- "-${telemetry_pid}"
wait "${telemetry_pid}" 2>/dev/null || true
PIDS=()

foreign_node="${TMP}/foreign-node"
cp -- "${NODE}" "${foreign_node}"
chmod 0700 "${foreign_node}"
T3CODE_TELEMETRY_ENABLED=false FAKE_HANG=1 setsid bash -c 'exec -a "$1" "$2" "${@:3}"' _ "${NODE}" "${foreign_node}" "${expected[@]:1}" >/dev/null 2>&1 &
forged_pid=$!
PIDS+=("${forged_pid}")
wait_for_cmdline "${forged_pid}" "${foreign_node}" "${expected[@]}"
manager start >/dev/null
kill -0 "${forged_pid}" || fail 'forged-argv foreign process was signaled'
manager stop >/dev/null
kill -- "-${forged_pid}"
wait "${forged_pid}" 2>/dev/null || true
PIDS=()

T3CODE_TELEMETRY_ENABLED=false FAKE_HANG=1 setsid "${expected[@]}" >"${TMP}/hung.log" 2>&1 &
hung_pid=$!
PIDS+=("${hung_pid}")
setsid "${NODE}" "${FOREIGN}" "${PORT}" >"${TMP}/foreign-health.log" 2>&1 &
health_pid=$!
PIDS+=("${health_pid}")
wait_for_cmdline "${hung_pid}" "${NODE}" "${expected[@]}"
wait_for_port "${PORT}"
if manager start >"${TMP}/misassociation.out" 2>&1; then fail 'foreign health listener was associated with the exact process'; fi
kill -0 "${health_pid}" || fail 'foreign health listener was killed'
if kill -0 "${hung_pid}" 2>/dev/null; then fail 'unhealthy exact process was not cleaned up'; fi
kill "${health_pid}"
wait "${health_pid}" 2>/dev/null || true
PIDS=()

# The foreground owner must coexist with hooks, forward diagnostics, terminate
# cleanly, and reject a killed service instead of keeping the container alive.
"${MANAGER}" serve >"${TMP}/serve.out" 2>&1 & serve_pid=$!
PIDS+=("${serve_pid}")
deadline=$((SECONDS + 20))
until manager status >/dev/null 2>&1 && grep -q 'fixture-service-ready' "${TMP}/serve.out"; do
  (( SECONDS < deadline )) || fail 'foreground readiness/output deadline'
  sleep .1
done
first="$(record)"; manager start >/dev/null
[[ "$(record)" == "$first" ]] || fail 'hook changed foreground service identity'
kill -TERM "$serve_pid"
wait "$serve_pid" || fail 'foreground SIGTERM did not exit cleanly'
if manager status >/dev/null 2>&1; then fail 'foreground shutdown left a service'; fi
PIDS=()
"${MANAGER}" serve >"${TMP}/serve-failure.out" 2>&1 & serve_pid=$!
PIDS+=("${serve_pid}")
deadline=$((SECONDS + 20))
until manager status >/dev/null 2>&1; do
  (( SECONDS < deadline )) || fail 'second foreground readiness deadline'
  sleep .1
done
read -r victim _ <"${RUNTIME}/server.pid"
kill -KILL "$victim"
deadline=$((SECONDS + 15))
while kill -0 "$serve_pid" 2>/dev/null; do
  (( SECONDS < deadline )) || fail 'foreground owner did not fail after service death'
  sleep .1
done
if wait "$serve_pid"; then fail 'foreground owner accepted a failed service'; fi
PIDS=()

printf '%s\n' 'PASS [T3 manager]: idempotence, locking, executable identity, stale metadata, listener ownership, and safe stop'
