#!/usr/bin/env bash
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/e2e/lib/catalog-native-markers.sh"
mode=present
adb_owned() {
	[ "$*" = 'logcat -d -v raw -s ReactNativeJS:I *:S' ] || return 90
	case "$mode" in
		present|failure)
			printf '%s\n' CATALOG_PERFORMANCE_NATIVE_READY_1
			# More than a pipe buffer after the marker: early-exit consumers fail.
			node -e 'process.stdout.write("unrelated app log\n".repeat(65536))'
			[ "$mode" != failure ] || return 42
			;;
		absent) printf '%s\n' CATALOG_PERFORMANCE_NATIVE_READY_2 ;;
		partial) printf '%s\n' CATALOG_PERFORMANCE_NATIVE_READY_10 ;;
		stall) timeout "${ADB_OWNED_TIMEOUT_SECONDS:?missing remaining budget}" sleep 5 ;;
	esac
}
catalog_native_marker_seen CATALOG_PERFORMANCE_NATIVE_READY_1
for mode in absent partial failure; do
	if catalog_native_marker_seen CATALOG_PERFORMANCE_NATIVE_READY_1; then
		echo "FAIL [catalog-native-markers]: $mode was accepted" >&2
		exit 1
	fi
done
mode=present
catalog_wait_for_native_marker CATALOG_PERFORMANCE_NATIVE_READY_1 1
mode=absent
started=$SECONDS
if catalog_wait_for_native_marker CATALOG_PERFORMANCE_NATIVE_READY_1 1; then
	echo 'FAIL [catalog-native-markers]: absent marker passed the wait' >&2
	exit 1
fi
(( SECONDS - started <= 2 ))
mode=stall
started=$SECONDS
if catalog_wait_for_native_marker CATALOG_PERFORMANCE_NATIVE_READY_1 1; then
	echo 'FAIL [catalog-native-markers]: stalled producer passed the wait' >&2
	exit 1
fi
(( SECONDS - started <= 2 ))
if catalog_wait_for_native_marker CATALOG_PERFORMANCE_NATIVE_READY_1 0; then
	echo 'FAIL [catalog-native-markers]: zero budget was accepted' >&2
	exit 1
fi
echo 'PASS [catalog-native-markers]: tests=8 producer-drained=1 absent-rejected=1 partial-rejected=1 producer-failure-rejected=1 wait-ready=1 wait-bounded=1 stalled-producer-bounded=1 invalid-budget-rejected=1'
