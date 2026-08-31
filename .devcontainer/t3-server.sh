#!/usr/bin/env bash
set -euo pipefail
umask 077

readonly ACTION="${1:-start}"
readonly NODE_BIN="/usr/local/bin/node"
readonly T3_ENTRYPOINT="/opt/devcontainer-tools/node_modules/t3/dist/bin.mjs"
readonly T3_VERSION="0.0.36"
readonly T3_HOST="0.0.0.0"
readonly T3_PORT="3773"
readonly T3_STATE_DIR="/home/node/.t3"
readonly T3_ENVIRONMENT_ID_FILE="${T3_STATE_DIR}/userdata/environment-id"
readonly WORKSPACE_DIR="/workspace"
readonly RUNTIME_DIR="/tmp/forgetfuldrinker-t3-server-$(id -u)"
readonly PID_FILE="${RUNTIME_DIR}/server.pid"
readonly LOCK_FILE="${RUNTIME_DIR}/manager.lock"
readonly SERVER_LOG="${RUNTIME_DIR}/server.log"
readonly HEALTH_URL="http://127.0.0.1:${T3_PORT}/.well-known/t3/environment"
readonly -a EXPECTED_ARGV=(
  "${NODE_BIN}"
  "${T3_ENTRYPOINT}"
  "start"
  "${WORKSPACE_DIR}"
  "--mode"
  "web"
  "--host"
  "${T3_HOST}"
  "--port"
  "${T3_PORT}"
  "--base-dir"
  "${T3_STATE_DIR}"
  "--no-browser"
  "--auto-bootstrap-project-from-cwd"
)

log() { printf '[t3-server] %s\n' "$*"; }
warn() { printf '[t3-server] Warning: %s\n' "$*" >&2; }

prepare_directories() {
  if [[ -L "${RUNTIME_DIR}" || ( -e "${RUNTIME_DIR}" && ! -d "${RUNTIME_DIR}" ) ]]; then
    warn "${RUNTIME_DIR} is not a real directory"
    return 1
  fi
  mkdir -p "${RUNTIME_DIR}"
  if [[ "$(stat -c '%u' "${RUNTIME_DIR}" 2>/dev/null)" != "$(id -u)" ]]; then
    warn "${RUNTIME_DIR} is not owned by the current user"
    return 1
  fi
  chmod 0700 "${RUNTIME_DIR}"

  if [[ -L "${T3_STATE_DIR}" || ! -d "${T3_STATE_DIR}" || ! -w "${T3_STATE_DIR}" ]]; then
    warn "${T3_STATE_DIR} is missing or not writable"
    return 1
  fi
  chmod 0700 "${T3_STATE_DIR}"
}

process_start_time() {
  local pid="$1"
  local stat_line rest
  stat_line="$(cat "/proc/${pid}/stat" 2>/dev/null)" || return 1
  rest="${stat_line##*) }"
  awk '{print $20}' <<<"${rest}"
}

process_is_group_leader() {
  local pid="$1"
  local stat_line rest process_group session
  stat_line="$(cat "/proc/${pid}/stat" 2>/dev/null)" || return 1
  rest="${stat_line##*) }"
  process_group="$(awk '{print $3}' <<<"${rest}")"
  session="$(awk '{print $4}' <<<"${rest}")"
  [[ "${process_group}" == "${pid}" && "${session}" == "${pid}" ]]
}

process_group_exists() {
  local wanted_group="$1"
  local proc stat_line rest process_group
  for proc in /proc/[0-9]*; do
    stat_line="$(cat "${proc}/stat" 2>/dev/null)" || continue
    rest="${stat_line##*) }"
    process_group="$(awk '{print $3}' <<<"${rest}")"
    [[ "${process_group}" == "${wanted_group}" ]] && return 0
  done
  return 1
}

cmdline_matches() {
  local pid="$1"
  local -a actual=()
  local index

  [[ -r "/proc/${pid}/cmdline" ]] || return 1
  mapfile -d '' -t actual < "/proc/${pid}/cmdline" || return 1
  [[ "${#actual[@]}" -eq "${#EXPECTED_ARGV[@]}" ]] || return 1
  for index in "${!EXPECTED_ARGV[@]}"; do
    [[ "${actual[$index]}" == "${EXPECTED_ARGV[$index]}" ]] || return 1
  done
}

process_matches() {
  local pid="$1"
  local expected_start_time="${2:-}"
  local actual_start_time

  [[ "${pid}" =~ ^[0-9]+$ ]] || return 1
  kill -0 "${pid}" 2>/dev/null || return 1
  [[ "$(stat -c '%u' "/proc/${pid}" 2>/dev/null)" == "$(id -u)" ]] || return 1
  cmdline_matches "${pid}" || return 1
  process_is_group_leader "${pid}" || return 1
  actual_start_time="$(process_start_time "${pid}")" || return 1
  [[ -z "${expected_start_time}" || "${actual_start_time}" == "${expected_start_time}" ]]
}

read_pid_record() {
  local pid start_time extra
  [[ -f "${PID_FILE}" ]] || return 1
  read -r pid start_time extra < "${PID_FILE}" || return 1
  [[ -z "${extra:-}" && "${pid}" =~ ^[0-9]+$ && "${start_time}" =~ ^[0-9]+$ ]] || return 1
  printf '%s %s\n' "${pid}" "${start_time}"
}

write_pid_record() {
  local pid="$1"
  local start_time="$2"
  local temporary="${PID_FILE}.tmp.$$"
  printf '%s %s\n' "${pid}" "${start_time}" > "${temporary}"
  chmod 0600 "${temporary}"
  mv -f "${temporary}" "${PID_FILE}"
}

matching_pids() {
  local proc pid
  for proc in /proc/[0-9]*; do
    pid="${proc##*/}"
    if process_matches "${pid}"; then
      printf '%s\n' "${pid}"
    fi
  done
}

port_is_open() {
  timeout 1 bash -c "</dev/tcp/127.0.0.1/${T3_PORT}" >/dev/null 2>&1
}

health_is_ready() {
  local descriptor expected_environment_id=""
  descriptor="$(curl --fail --silent --show-error --max-time 2 "${HEALTH_URL}" 2>/dev/null)" || return 1
  if [[ -s "${T3_ENVIRONMENT_ID_FILE}" ]]; then
    expected_environment_id="$(tr -d '\r\n' < "${T3_ENVIRONMENT_ID_FILE}")"
  fi
  "${NODE_BIN}" -e '
    const [raw, expectedVersion, expectedEnvironmentId] = process.argv.slice(1);
    const descriptor = JSON.parse(raw);
    if (descriptor.serverVersion !== expectedVersion) process.exit(1);
    if (expectedEnvironmentId && descriptor.environmentId !== expectedEnvironmentId) process.exit(1);
  ' "${descriptor}" "${T3_VERSION}" "${expected_environment_id}" >/dev/null 2>&1
}

stop_exact_process() {
  local pid="$1"
  local expected_start_time="${2:-}"
  local remaining

  process_matches "${pid}" "${expected_start_time}" || return 0
  kill -- "-${pid}" 2>/dev/null || true
  for remaining in $(seq 1 10); do
    process_group_exists "${pid}" || return 0
    sleep 1
  done
  if process_group_exists "${pid}"; then
    kill -9 -- "-${pid}" 2>/dev/null || true
  fi
}

observe_healthy_server() {
  local record pid start_time
  local -a matches=()

  if record="$(read_pid_record 2>/dev/null)"; then
    read -r pid start_time <<<"${record}"
    if process_matches "${pid}" "${start_time}" && health_is_ready; then
      printf '%s %s\n' "${pid}" "${start_time}"
      return 0
    fi
  fi
  mapfile -t matches < <(matching_pids)
  if [[ "${#matches[@]}" -gt 1 ]]; then
    warn "multiple exact T3 server processes were found; refusing to choose one"
    return 2
  fi
  if [[ "${#matches[@]}" -eq 1 ]] && health_is_ready; then
    pid="${matches[0]}"
    start_time="$(process_start_time "${pid}")"
    printf '%s %s\n' "${pid}" "${start_time}"
    return 0
  fi
  return 1
}

repair_before_start() {
  local existing pid start_time
  local -a matches=()

  if existing="$(observe_healthy_server)"; then
    read -r pid start_time <<<"${existing}"
    write_pid_record "${pid}" "${start_time}"
    printf '%s %s\n' "${pid}" "${start_time}"
    return 0
  else
    case "$?" in
      2) return 2 ;;
    esac
  fi

  rm -f "${PID_FILE}"
  mapfile -t matches < <(matching_pids)
  if [[ "${#matches[@]}" -gt 1 ]]; then
    warn "multiple exact T3 server processes were found; refusing to choose one"
    return 2
  fi
  if [[ "${#matches[@]}" -eq 1 ]]; then
    pid="${matches[0]}"
    start_time="$(process_start_time "${pid}")"
    stop_exact_process "${pid}" "${start_time}"
  fi
  return 1
}

start_server() {
  local existing launch_pid pid start_time attempt
  local -a matches=()

  if existing="$(repair_before_start)"; then
    read -r pid start_time <<<"${existing}"
    log "already running and healthy (PID ${pid})"
    return 0
  else
    case "$?" in
      2) return 1 ;;
    esac
  fi

  if port_is_open; then
    warn "port ${T3_PORT} is occupied by an unmanaged listener; leaving it untouched"
    return 1
  fi
  [[ -x "${NODE_BIN}" ]] || { warn "required Node executable is unavailable"; return 1; }
  [[ -r "${T3_ENTRYPOINT}" ]] || { warn "the exact T3 ${T3_VERSION} entrypoint is unavailable"; return 1; }
  [[ -d "${WORKSPACE_DIR}" ]] || { warn "${WORKSPACE_DIR} is unavailable"; return 1; }

  log "starting T3 ${T3_VERSION} on container port ${T3_PORT}"
  : > "${SERVER_LOG}"
  chmod 0600 "${SERVER_LOG}"
  T3CODE_TELEMETRY_ENABLED=false \
    nohup setsid "${EXPECTED_ARGV[@]}" </dev/null >"${SERVER_LOG}" 2>&1 9>&- &
  launch_pid=$!

  for attempt in $(seq 1 30); do
    mapfile -t matches < <(matching_pids)
    if [[ "${#matches[@]}" -eq 1 ]] && health_is_ready; then
      pid="${matches[0]}"
      start_time="$(process_start_time "${pid}")"
      write_pid_record "${pid}" "${start_time}"
      log "ready (PID ${pid})"
      return 0
    fi
    if [[ "${#matches[@]}" -gt 1 ]]; then
      warn "multiple exact T3 server processes appeared during startup"
      break
    fi
    if ! kill -0 "${launch_pid}" 2>/dev/null && [[ "${#matches[@]}" -eq 0 ]]; then
      break
    fi
    sleep 1
  done

  mapfile -t matches < <(matching_pids)
  for pid in "${matches[@]}"; do
    start_time="$(process_start_time "${pid}")"
    stop_exact_process "${pid}" "${start_time}"
  done
  rm -f "${PID_FILE}"
  warn "T3 did not become healthy within the bounded startup window; diagnostics are in ${SERVER_LOG}"
  return 1
}

stop_server() {
  local record pid start_time
  local -a matches=()

  if record="$(read_pid_record 2>/dev/null)"; then
    read -r pid start_time <<<"${record}"
    if process_matches "${pid}" "${start_time}"; then
      stop_exact_process "${pid}" "${start_time}"
    fi
  fi
  rm -f "${PID_FILE}"

  mapfile -t matches < <(matching_pids)
  for pid in "${matches[@]}"; do
    start_time="$(process_start_time "${pid}")"
    stop_exact_process "${pid}" "${start_time}"
  done
  log "stopped"
}

status_server() {
  local record pid start_time
  local -a matches=()
  if record="$(observe_healthy_server)"; then
    read -r pid start_time <<<"${record}"
    log "running and healthy (PID ${pid})"
    return 0
  fi
  mapfile -t matches < <(matching_pids)
  if [[ "${#matches[@]}" -eq 1 ]]; then
    log "running but unhealthy (PID ${matches[0]})"
    return 1
  fi
  if [[ "${#matches[@]}" -gt 1 ]]; then
    warn "multiple exact T3 server processes were found"
    return 1
  fi
  log "not running"
  return 1
}

prepare_directories
exec 9>"${LOCK_FILE}"
if ! flock -w 10 9; then
  warn "could not acquire the manager lock within 10 seconds"
  exit 1
fi

case "${ACTION}" in
  start) start_server ;;
  stop) stop_server ;;
  status) status_server ;;
  *)
    warn "usage: $0 <start|stop|status>"
    exit 2
    ;;
esac
