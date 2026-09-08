#!/usr/bin/env bash
# Story 4.1: owned debug-device seed, native scroll, frame export, strict judge, receipt.
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SOCKET="${CATALOG_PERF_ADB_SOCKET:-tcp:host.docker.internal:5037}"
SERIAL="emulator-5554"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
PKG="com.forgetfuldrinker"
APK="${CATALOG_PERF_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
MAESTRO="${CATALOG_PERF_MAESTRO:-maestro}"
FLOW="$REPO_ROOT/.maestro/catalog-performance.yaml"
ARTIFACT="$REPO_ROOT/_bmad-output/test-artifacts/catalog-performance-story-4-1.json"
SOURCE_HEAD="$(git -C "$REPO_ROOT" rev-parse HEAD)"
export ADB_SERVER_SOCKET="$SOCKET" ANDROID_SERIAL="$SERIAL"
adb_owned() { ADB_SERVER_SOCKET="$SOCKET" timeout 60 adb -s "$SERIAL" "$@"; }

write_pending() {
	local reason="$1"
	node - "$ARTIFACT" "$SOURCE_HEAD" "$reason" <<'EOF'
const fs = require("node:fs");
const [path, sourceHead, reason] = process.argv.slice(2);
const receipt = { story: "4.1", sourceHead, status: "PRECONDITION-MISSING", target: "Pixel_9_Pro_XL_015", serial: "emulator-5554", platform: "android", corpusCount: 0, frameCount: 0, exclusions: [], frameDurationsMs: [], measuredMeanMs: null, budgetMs: 1000 / 60, observedPrerequisite: reason, command: "scripts/dev/test-e2e.sh catalog-performance", claim: "No native scrolling, frame-rate, assistive-technology, or representative-ARM qualification claim." };
fs.writeFileSync(path, `${JSON.stringify(receipt, null, 2)}\n`);
EOF
}

missing=""
command -v adb >/dev/null 2>&1 || missing="adb client unavailable"
command -v "$MAESTRO" >/dev/null 2>&1 || missing="${missing:+$missing; }Maestro unavailable"
[ -f "$APK" ] || missing="${missing:+$missing; }debug APK absent at $APK"
[ -f "$FLOW" ] || missing="${missing:+$missing; }flow absent at .maestro/catalog-performance.yaml"
actual_avd="$(adb_owned shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r' || true)"
[ "$actual_avd" = "$EXPECTED_AVD" ] || missing="${missing:+$missing; }assigned serial reports AVD '${actual_avd:-unknown}', expected '$EXPECTED_AVD'"
if ! python3 "$REPO_ROOT/scripts/dev/check-local-project-adb.py" --host 127.0.0.1 --port 5037 --serial "$SERIAL" --avd "$EXPECTED_AVD" >/dev/null 2>&1; then
	missing="${missing:+$missing; }local Maestro bridge does not expose $EXPECTED_AVD at $SERIAL"
fi
if [ -n "$missing" ]; then
	write_pending "$missing"
	echo "PRECONDITION-MISSING: $missing" >&2
	exit 1
fi

adb_owned install -r "$APK" >/dev/null || { write_pending "debug APK install failed"; exit 1; }
adb_owned shell pm clear "$PKG" >/dev/null || { write_pending "owned app-data clear failed"; exit 1; }
adb_owned reverse tcp:8081 tcp:8015 >/dev/null || { write_pending "Metro reverse tcp:8081 to tcp:8015 failed"; exit 1; }
prefs='<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="debug_http_host">localhost:8081</string></map>'
encoded="$(printf '%s' "$prefs" | base64 | tr -d '\n')"
adb_owned shell "run-as $PKG sh -c 'mkdir -p shared_prefs; printf %s $encoded | base64 -d > shared_prefs/${PKG}_preferences.xml'" >/dev/null || { write_pending "app-scoped Metro host pin failed"; exit 1; }
adb_owned logcat -c >/dev/null || { write_pending "logcat clear failed"; exit 1; }
capture="$(mktemp "${TMPDIR:-/tmp}/catalog-performance.XXXXXX.log")"
if ! timeout "${CATALOG_PERF_MAESTRO_TIMEOUT:-1800}" "$MAESTRO" --device "$SERIAL" test "$FLOW" >"$capture" 2>&1; then
	write_pending "native seed/scroll Maestro flow failed; capture=$capture"
	tail -20 "$capture" >&2
	exit 1
fi
marker="$(adb_owned logcat -d -v raw 2>/dev/null | sed -n 's/^.*CATALOG_PERFORMANCE_RECEIPT=//p' | tail -1)"
if [ -z "$marker" ]; then
	write_pending "native frame export marker absent after real scroll; capture=$capture"
	echo "PRECONDITION-MISSING: native frame export marker absent; capture=$capture" >&2
	exit 1
fi
node - "$ARTIFACT" "$SOURCE_HEAD" "$marker" <<'EOF'
const fs = require("node:fs");
const [path, sourceHead, encoded] = process.argv.slice(2);
const receipt = JSON.parse(encoded);
receipt.story = "4.1";
receipt.sourceHead = sourceHead;
receipt.target = "Pixel_9_Pro_XL_015";
receipt.serial = "emulator-5554";
receipt.command = "scripts/dev/test-e2e.sh catalog-performance";
receipt.claim = receipt.status === "PASS" ? "Native x86_64 development performance only; no representative-ARM or assistive-technology claim." : "No native 60 fps compliance claim.";
fs.writeFileSync(path, `${JSON.stringify(receipt, null, 2)}\n`);
EOF
bash "$REPO_ROOT/scripts/gates/check-catalog-performance.sh" --require-native "$REPO_ROOT"
