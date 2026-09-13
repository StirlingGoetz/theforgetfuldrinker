#!/usr/bin/env bash
# Caller supplies adb_owned (exact owned device and a bounded command timeout).
catalog_native_marker_seen() {
	# Drain the producer: grep -q closes its pipe at the first match, which can
	# stall adb or yield SIGPIPE under pipefail despite a valid readiness marker.
	# Raw app-only logging also avoids collecting the emulator's system log.
	adb_owned logcat -d -v raw -s ReactNativeJS:I '*:S' 2>/dev/null |
		grep -Fx -- "$1" >/dev/null
}

catalog_wait_for_native_marker() {
	local marker="$1" budget="$2" deadline remaining
	[[ "$budget" =~ ^[1-9][0-9]*$ ]] || return 2
	deadline=$((SECONDS + budget))
	while (( SECONDS < deadline )); do
		remaining=$((deadline - SECONDS))
		# SECONDS may tick between the loop guard and this calculation. Never
		# pass zero to timeout: zero disables its time limit.
		(( remaining > 0 )) || break
		# Each command receives only the remaining wall-clock budget, so a lost
		# bridge cannot turn 120 polls into 120 separate 60-second timeouts.
		if ADB_OWNED_TIMEOUT_SECONDS="$remaining" catalog_native_marker_seen "$marker"; then
			return 0
		fi
		if (( SECONDS < deadline )); then sleep 1; fi
	done
	return 1
}
