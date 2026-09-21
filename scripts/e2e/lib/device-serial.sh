# Resolve the owned AVD's current emulator placement through the contract socket.
# Serials move with AVD start order (founder-ruled 2026-09-21); ownership stays by
# AVD name, proven per call by the runners' explicit-serial AVD checks. This lib
# performs only read-only queries: never a shared-server lifecycle command.
resolve_owned_serial() { # <expected-avd> <socket> <probe-path>
	local expected_avd="$1" socket="$2" probe="$3"
	local socket_host socket_port observed
	[ -n "${PROJECT_ANDROID_SERIAL:-}" ] && { printf '%s\n' "$PROJECT_ANDROID_SERIAL"; return 0; }
	socket_host="${socket#tcp:}"
	socket_host="${socket_host%%:*}"
	socket_port="${socket##*:}"
	command -v python3 >/dev/null 2>&1 || {
		printf 'PRECONDITION-MISSING: python3 is unavailable for the AVD placement probe\n' >&2
		return 1
	}
	observed="$(python3 "$probe" --resolve "$expected_avd" --host "$socket_host" --port "$socket_port" 2>&1)" || {
		printf 'PRECONDITION-MISSING: %s\n' "$observed" >&2
		return 1
	}
	printf '%s\n' "$observed"
}
