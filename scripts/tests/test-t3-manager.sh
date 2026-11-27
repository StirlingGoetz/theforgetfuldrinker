#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TMP="$(mktemp -d "${TMPDIR:-/tmp}/forgetfuldrinker-t3-manager-test.XXXXXX")"
MANAGER="${TMP}/t3-server.sh"
NODE="$(readlink -f "$(command -v node)")"
FAKE="${TMP}/fake-t3"
FOREIGN="${TMP}/foreign-health.mjs"
STATE="${TMP}/state"
WORKSPACE="${TMP}/workspace"
RUNTIME="${TMP}/runtime"
MANAGED_RECORD=""
PIDS=()
CHECKED=0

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
  if [[ -n "${owned_child:-}" && -n "${child_start:-}" &&
        "$(readlink -f "/proc/${owned_child}/exe" 2>/dev/null)" == "${FAKE}" &&
        "$(awk '{print $22}' "/proc/${owned_child}/stat" 2>/dev/null)" == "${child_start}" ]]; then
    kill -KILL "${owned_child}" 2>/dev/null
  fi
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

# ELF fixture exercises direct-native argv and /proc/exe custody (no script wrapper).
cat >"${TMP}/fake-t3.c" <<'C'
#include <arpa/inet.h>
#include <stdio.h>
#include <signal.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <unistd.h>
int main(int argc, char **argv) {
  if (argc == 2 && !strcmp(argv[1], "--version")) { puts("t3 v0.1.11"); return 0; }
  if (argc < 2 || strcmp(argv[1], "start")) return 2;
  if (getenv("FAKE_HANG")) for (;;) pause();
  if (getenv("FAKE_CHILD_FILE") && fork()==0) {
    signal(SIGTERM,SIG_IGN);
    FILE *record=fopen(getenv("FAKE_CHILD_FILE"),"w");
    if (!record) return 5;
    fprintf(record,"%d\n",getpid()); fclose(record);
    for (;;) pause();
  }
  int port=0;
  for (int i=1;i+1<argc;i++) if (!strcmp(argv[i],"--port")) port=atoi(argv[i+1]);
  int server=socket(AF_INET,SOCK_STREAM,0), one=1;
  setsockopt(server,SOL_SOCKET,SO_REUSEADDR,&one,sizeof(one));
  struct sockaddr_in address={.sin_family=AF_INET,.sin_port=htons(port),.sin_addr.s_addr=htonl(INADDR_ANY)};
  if (bind(server,(struct sockaddr*)&address,sizeof(address)) || listen(server,16)) return 3;
  puts("fixture-service-ready"); fflush(stdout);
  for (;;) {
    int client=accept(server,NULL,NULL); if(client<0) return 4;
    char request[4096]; read(client,request,sizeof(request));
    const char *id=getenv("FAKE_EMPTY_ID") ? "" : "test-environment";
    char body[256],response[512];
    int size=snprintf(body,sizeof(body),"{\"environmentId\":\"%s\",\"serverVersion\":\"0.1.11\"}",id);
    int bytes=snprintf(response,sizeof(response),"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: %d\r\nConnection: close\r\n\r\n%s",size,body);
    write(client,response,bytes); close(client);
  }
}
C
cc -Wall -Wextra -Werror "${TMP}/fake-t3.c" -o "${FAKE}"
cat >"${FOREIGN}" <<'NODE'
import http from 'node:http';
const port = Number(process.argv[2]);
http.createServer((request, response) => {
  response.setHeader('content-type', 'application/json');
  response.end(JSON.stringify({environmentId: 'test-environment', serverVersion: '0.1.11'}));
}).listen(port, '0.0.0.0');
NODE

sed \
  -e "s|^readonly T3_BIN=.*|readonly T3_BIN=\"${FAKE}\"|" \
  -e "s|^readonly T3_PORT=.*|readonly T3_PORT=\"${PORT}\"|" \
  -e "s|^readonly T3_STATE_DIR=.*|readonly T3_STATE_DIR=\"${STATE}\"|" \
  -e "s|^readonly WORKSPACE_DIR=.*|readonly WORKSPACE_DIR=\"${WORKSPACE}\"|" \
  -e "s|^readonly RUNTIME_DIR=.*|readonly RUNTIME_DIR=\"${RUNTIME}\"|" \
  -e 's/seq 1 30/seq 1 5/' \
  -e 's/seq 1 10/seq 1 2/' \
  "${ROOT}/.devcontainer/t3-server.sh" >"${MANAGER}"
chmod 0700 "${MANAGER}"
# Failure hooks affect only this disposable manager's private fence temporary file.
cat >"${TMP}/fence-failure-hooks.sh" <<'HOOKS'
printf() {
  if [[ "${temporary:-}" == "${STOP_FENCE_FILE}.tmp."* ]]; then
    case "${FENCE_TEST_FAILURE:-}" in
      write) return 1 ;;
      partial) builtin printf '%s' "$2"; return 1 ;;
    esac
  fi
  builtin printf "$@"
}
chmod() {
  if [[ "${FENCE_TEST_FAILURE:-}" == chmod && "$1" == 0600 &&
        "$2" == "${STOP_FENCE_FILE}.tmp."* ]]; then return 1; fi
  command chmod "$@"
}
HOOKS
# Source hooks in the disposable fixture only; production source is not rewritten.
sed -i "/^log()/a source \"${TMP}/fence-failure-hooks.sh\"" "${MANAGER}"
manager() { "${MANAGER}" "$@"; }
record() { cat "${RUNTIME}/server.pid"; }

: >"${STATE}/userdata/environment-id"
if FAKE_EMPTY_ID=1 manager start >"${TMP}/empty-environment.out" 2>&1; then fail 'empty environment identity was accepted'; fi
CHECKED=$((CHECKED + 1))
printf '%s\n' 'test-environment' >"${STATE}/userdata/environment-id"

expected=(
  "${FAKE}" start "${WORKSPACE}" --mode web --host 0.0.0.0
  --port "${PORT}" --base-dir "${STATE}" --no-browser --auto-bootstrap-project-from-cwd
)

T3CODE_TELEMETRY_ENABLED=true T3CODE_CLOUDFLARED_PATH=/hostile manager start >/dev/null
MANAGED_RECORD="$(record)"
first="${MANAGED_RECORD}"
T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null FAKE_HANG=1 setsid "${FAKE}" start "${WORKSPACE}" --mode web --host 0.0.0.0 --port "${PORT}" --base-dir "${STATE}" --no-browser --auto-bootstrap-project-from-cwd >/dev/null 2>&1 &
duplicate_pid=$!
PIDS+=("${duplicate_pid}")
wait_for_cmdline "${duplicate_pid}" "${FAKE}" "${expected[@]}"
if manager status >"${TMP}/duplicate.out" 2>&1; then fail 'duplicate exact process was accepted'; fi
CHECKED=$((CHECKED + 1))
kill -- "-${duplicate_pid}"
wait "${duplicate_pid}" 2>/dev/null || true
PIDS=()
manager status >/dev/null
manager start >/dev/null
[[ "$(record)" == "${first}" ]] || fail 'repeated start changed the managed PID'
CHECKED=$((CHECKED + 1))
manager start >/dev/null & first_start=$!
manager start >/dev/null & second_start=$!
wait "${first_start}"
wait "${second_start}"
[[ "$(record)" == "${first}" ]] || fail 'concurrent starts created another server'
CHECKED=$((CHECKED + 1))
# A failed/short write or failed chmod cannot permit even the initial TERM.
for failure in write partial chmod; do
  if FENCE_TEST_FAILURE="$failure" manager stop >"${TMP}/failed-fence-${failure}.out" 2>&1; then
    fail "${failure} fence operation was accepted"
  fi
  CHECKED=$((CHECKED + 1))
  manager status >/dev/null || fail "${failure} fence operation signalled the healthy process/listener"
  [[ "$(record)" == "${first}" ]] || fail "${failure} fence operation changed PID/start custody"
  [[ ! -e "${RUNTIME}/incomplete-stop.pid" ]] || fail "${failure} fence operation published incomplete custody"
  [[ -z "$(find "${RUNTIME}" -maxdepth 1 -name 'incomplete-stop.pid.tmp.*' -print -quit)" ]] || fail "${failure} fence operation leaked a partial temporary"
  CHECKED=$((CHECKED + 4))
done
manager stop >/dev/null
manager stop >/dev/null

python3 -m http.server "${PORT}" --bind 127.0.0.1 >"${TMP}/foreign.log" 2>&1 &
foreign_pid=$!
PIDS+=("${foreign_pid}")
wait_for_port "${PORT}"
if manager start >"${TMP}/collision.out" 2>&1; then fail 'foreign listener was accepted'; fi
CHECKED=$((CHECKED + 1))
kill -0 "${foreign_pid}" || fail 'foreign listener was killed'
CHECKED=$((CHECKED + 1))
kill "${foreign_pid}"
wait "${foreign_pid}" 2>/dev/null || true
PIDS=()

setsid /usr/bin/yes stale-foreign > /dev/null & stale_pid=$!
PIDS+=("${stale_pid}")
stale_start="$(awk '{print $22}' "/proc/${stale_pid}/stat")"
printf '%s %s\n' "${stale_pid}" "${stale_start}" >"${RUNTIME}/server.pid"
manager start >/dev/null
kill -0 "${stale_pid}" || fail 'stale foreign PID record was signaled'
CHECKED=$((CHECKED + 1))
manager stop >/dev/null
kill "${stale_pid}"
wait "${stale_pid}" 2>/dev/null || true
PIDS=()

T3CODE_TELEMETRY_ENABLED=true FAKE_HANG=1 setsid "${expected[@]}" >"${TMP}/telemetry-enabled.log" 2>&1 &
telemetry_pid=$!
PIDS+=("${telemetry_pid}")
wait_for_cmdline "${telemetry_pid}" "${FAKE}" "${expected[@]}"
manager start >/dev/null
kill -0 "${telemetry_pid}" || fail 'telemetry-enabled foreign process was signaled'
CHECKED=$((CHECKED + 1))
manager stop >/dev/null
kill -- "-${telemetry_pid}"
wait "${telemetry_pid}" 2>/dev/null || true
PIDS=()

T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/hostile FAKE_HANG=1 setsid "${expected[@]}" >/dev/null 2>&1 &
relay_pid=$!
wait_for_cmdline "${relay_pid}" "${FAKE}" "${expected[@]}"
manager start >/dev/null
kill -0 "${relay_pid}" || fail 'hostile-relay foreign process was signaled'
CHECKED=$((CHECKED + 1))
manager stop >/dev/null
kill -- "-${relay_pid}"
wait "${relay_pid}" 2>/dev/null || true

env -u T3CODE_CLOUDFLARED_PATH T3CODE_TELEMETRY_ENABLED=false FAKE_HANG=1 setsid "${expected[@]}" >/dev/null 2>&1 &
missing_relay_pid=$!
wait_for_cmdline "${missing_relay_pid}" "${FAKE}" "${expected[@]}"
manager start >/dev/null
kill -0 "${missing_relay_pid}" || fail 'missing-relay foreign process was signaled'
CHECKED=$((CHECKED + 1))
manager stop >/dev/null
kill -- "-${missing_relay_pid}"
wait "${missing_relay_pid}" 2>/dev/null || true

foreign_node="${TMP}/foreign-node"
cp -- "${FAKE}" "${foreign_node}"
chmod 0700 "${foreign_node}"
T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null FAKE_HANG=1 setsid bash -c 'exec -a "$1" "$2" "${@:3}"' _ "${FAKE}" "${foreign_node}" "${expected[@]:1}" >/dev/null 2>&1 &
forged_pid=$!
PIDS+=("${forged_pid}")
wait_for_cmdline "${forged_pid}" "${foreign_node}" "${expected[@]}"
manager start >/dev/null
kill -0 "${forged_pid}" || fail 'forged-argv foreign process was signaled'
CHECKED=$((CHECKED + 1))
manager stop >/dev/null
kill -- "-${forged_pid}"
wait "${forged_pid}" 2>/dev/null || true
PIDS=()

T3CODE_TELEMETRY_ENABLED=false T3CODE_CLOUDFLARED_PATH=/dev/null FAKE_HANG=1 setsid "${expected[@]}" >"${TMP}/hung.log" 2>&1 &
hung_pid=$!
PIDS+=("${hung_pid}")
setsid "${NODE}" "${FOREIGN}" "${PORT}" >"${TMP}/foreign-health.log" 2>&1 &
health_pid=$!
PIDS+=("${health_pid}")
wait_for_cmdline "${hung_pid}" "${FAKE}" "${expected[@]}"
wait_for_port "${PORT}"
if manager start >"${TMP}/misassociation.out" 2>&1; then fail 'foreign health listener was associated with the exact process'; fi
CHECKED=$((CHECKED + 1))
kill -0 "${health_pid}" || fail 'foreign health listener was killed'
CHECKED=$((CHECKED + 1))
if kill -0 "${hung_pid}" 2>/dev/null; then fail 'unhealthy exact process was not cleaned up'; fi
CHECKED=$((CHECKED + 1))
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
CHECKED=$((CHECKED + 1))
  sleep .1
done
first="$(record)"; manager start >/dev/null
[[ "$(record)" == "$first" ]] || fail 'hook changed foreground service identity'
CHECKED=$((CHECKED + 1))
kill -TERM "$serve_pid"
wait "$serve_pid" || fail 'foreground SIGTERM did not exit cleanly'
CHECKED=$((CHECKED + 1))
if manager status >/dev/null 2>&1; then fail 'foreground shutdown left a service'; fi
CHECKED=$((CHECKED + 1))
PIDS=()
"${MANAGER}" serve >"${TMP}/serve-failure.out" 2>&1 & serve_pid=$!
PIDS+=("${serve_pid}")
deadline=$((SECONDS + 20))
until manager status >/dev/null 2>&1; do
  (( SECONDS < deadline )) || fail 'second foreground readiness deadline'
CHECKED=$((CHECKED + 1))
  sleep .1
done
read -r victim _ <"${RUNTIME}/server.pid"
kill -KILL "$victim"
deadline=$((SECONDS + 15))
while kill -0 "$serve_pid" 2>/dev/null; do
  (( SECONDS < deadline )) || fail 'foreground owner did not fail after service death'
CHECKED=$((CHECKED + 1))
  sleep .1
done
if wait "$serve_pid"; then fail 'foreground owner accepted a failed service'; fi
CHECKED=$((CHECKED + 1))
PIDS=()

# Failed stop retains exact custody and cannot turn green on a later invocation.
FAKE_CHILD_FILE="${TMP}/owned-child.pid" manager start >/dev/null
leader_record="$(record)"
read -r leader leader_start <<<"${leader_record}"
deadline=$((SECONDS + 10))
until [[ -s "${TMP}/owned-child.pid" ]]; do
  (( SECONDS < deadline )) || fail 'TERM-resistant child did not become ready'
  sleep .1
done
read -r owned_child <"${TMP}/owned-child.pid"
child_start="$(awk '{print $22}' "/proc/${owned_child}/stat")"
if manager stop >"${TMP}/incomplete-stop.out" 2>&1; then fail 'leader loss with surviving child was reported stopped'; fi
CHECKED=$((CHECKED + 1))
[[ "$(record)" == "${leader_record}" && "$(cat "${RUNTIME}/incomplete-stop.pid")" == "${leader_record}" ]] || fail 'failed stop lost exact custody record/fence'
CHECKED=$((CHECKED + 1))
for action in stop start status; do
  if manager "$action" >"${TMP}/fenced-${action}.out" 2>&1; then fail "incomplete stop fence allowed ${action}"; fi
  CHECKED=$((CHECKED + 1))
done
[[ "$(readlink -f "/proc/${owned_child}/exe")" == "${FAKE}" && "$(awk '{print $22}' "/proc/${owned_child}/stat")" == "${child_start}" ]] || fail 'test-owned child identity drifted; refusing signal'
CHECKED=$((CHECKED + 1))
kill -KILL "${owned_child}"
deadline=$((SECONDS + 10))
while [[ -r "/proc/${owned_child}/stat" && "$(awk '{print $3}' "/proc/${owned_child}/stat" 2>/dev/null || true)" != Z ]]; do
  (( SECONDS < deadline )) || fail 'test-owned child did not exit after verified cleanup'
  sleep .1
done
# This test owns its fixture and exact runtime directory; production never auto-clears the fence.
rm "${RUNTIME}/incomplete-stop.pid" "${RUNTIME}/server.pid"
manager stop >/dev/null
CHECKED=$((CHECKED + 1))

printf '%s\n' "PASS [T3 manager]: checked=${CHECKED} native argv, relay override, idempotence, locking, executable identity, stale metadata, listener ownership, and safe stop"
