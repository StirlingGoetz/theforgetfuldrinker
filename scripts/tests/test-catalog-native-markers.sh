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
	esac
}
catalog_native_marker_seen CATALOG_PERFORMANCE_NATIVE_READY_1
for mode in absent partial failure; do
	if catalog_native_marker_seen CATALOG_PERFORMANCE_NATIVE_READY_1; then
		echo "FAIL [catalog-native-markers]: $mode was accepted" >&2
		exit 1
	fi
done
echo 'PASS [catalog-native-markers]: tests=4 producer-drained=1 absent-rejected=1 partial-rejected=1 producer-failure-rejected=1'
