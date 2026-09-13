#!/usr/bin/env bash
# Caller supplies adb_owned (exact owned device and a bounded command timeout).
catalog_native_marker_seen() {
	# Drain the producer: grep -q closes its pipe at the first match, which can
	# stall adb or yield SIGPIPE under pipefail despite a valid readiness marker.
	# Raw app-only logging also avoids collecting the emulator's system log.
	adb_owned logcat -d -v raw -s ReactNativeJS:I '*:S' 2>/dev/null |
		grep -Fx -- "$1" >/dev/null
}
