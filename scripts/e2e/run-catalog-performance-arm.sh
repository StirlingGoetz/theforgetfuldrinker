#!/usr/bin/env bash
# Story 4.1: owned debug-device seed, native scroll, frame export, strict judge, receipt.
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SOCKET="${CATALOG_PERF_ADB_SOCKET:-tcp:host.docker.internal:5037}"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
. "$SCRIPT_DIR/lib/device-serial.sh"
. "$SCRIPT_DIR/lib/device-cleanup.sh"
# Placement is resolved dynamically (serials move with AVD start order, founder-ruled
# 2026-09-21); ownership stays by AVD name and is re-proven before every mutation.
PLACEMENT_ERROR=""
SERIAL="emulator-none"
if SERIAL="$(resolve_owned_serial "$EXPECTED_AVD" "$SOCKET" "$REPO_ROOT/scripts/dev/check-local-project-adb.py")"; then
	:
else
	PLACEMENT_ERROR="assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET"
fi
PKG="com.forgetfuldrinker"
APK="${CATALOG_PERF_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
MAESTRO="${CATALOG_PERF_MAESTRO:-maestro}"
FLOW="$REPO_ROOT/.maestro/catalog-performance.yaml"
SCROLL_FLOW="$REPO_ROOT/.maestro/catalog-performance-scroll.yaml"
FRAMESTATS_PARSER="$REPO_ROOT/scripts/e2e/lib/parse-android-framestats.mjs"
# RQ-4.1 pins the original failed receipt. New attempts must never overwrite it.
ARTIFACT="$REPO_ROOT/_bmad-output/test-artifacts/catalog-performance-story-4-1-current.json"
SOURCE_HEAD="$(git -C "$REPO_ROOT" rev-parse HEAD)"
PERFORMANCE_URL='forgetfuldrinker://catalog?catalogPerformanceSeed=512\&catalogPerformanceAuthorization=story-4.1-native-runner-v1'
export ADB_SERVER_SOCKET="$SOCKET" ANDROID_SERIAL="$SERIAL"
adb_owned() { ADB_SERVER_SOCKET="$SOCKET" timeout "${ADB_OWNED_TIMEOUT_SECONDS:-60}" adb -s "$SERIAL" "$@"; }
. "$SCRIPT_DIR/lib/catalog-native-markers.sh"

write_pending() {
	local reason="$1"
	node - "$ARTIFACT" "$SOURCE_HEAD" "$reason" "$SERIAL" <<'EOF'
const fs = require("node:fs");
const [path, sourceHead, reason, serial] = process.argv.slice(2);
const receipt = { story: "4.1", sourceHead, status: "PRECONDITION-MISSING", target: "Pixel_9_Pro_XL_015", serial, platform: "android", corpusCount: 0, frameCount: 0, exclusions: [], frameDurationsMs: [], measuredMeanMs: null, budgetMs: 1000 / 60, observedPrerequisite: reason, command: "scripts/dev/test-e2e.sh catalog-performance", claim: "No native scrolling, frame-rate, assistive-technology, or representative-ARM qualification claim." };
fs.writeFileSync(path, `${JSON.stringify(receipt, null, 2)}\n`);
EOF
}

missing=""
[ -z "$PLACEMENT_ERROR" ] || missing="$PLACEMENT_ERROR"
command -v adb >/dev/null 2>&1 || missing="${missing:+$missing; }adb client unavailable"
command -v "$MAESTRO" >/dev/null 2>&1 || missing="${missing:+$missing; }Maestro unavailable"
[ -f "$APK" ] || missing="${missing:+$missing; }debug APK absent at $APK"
[ -f "$FLOW" ] || missing="${missing:+$missing; }flow absent at .maestro/catalog-performance.yaml"
[ -f "$SCROLL_FLOW" ] || missing="${missing:+$missing; }scroll flow absent at .maestro/catalog-performance-scroll.yaml"
[ -f "$FRAMESTATS_PARSER" ] || missing="${missing:+$missing; }Android framestats parser absent"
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

# Self-cleaning (BMAD test-quality DoD): the three trials each seed a 512-row
# store, so the LAST trial's corpus would otherwise outlive the run. Registered
# only after ownership is proven above, so a refused placement never triggers a
# write; the restore then runs on every exit path and fails the run when it
# cannot be proven (never a silent leak).
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$EXPECTED_AVD" "$PKG" "catalog-performance" "${ADB_OWNED_TIMEOUT_SECONDS:-60}"
adb_owned install -r "$APK" >/dev/null || { write_pending "debug APK install failed"; exit 1; }
prefs='<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="debug_http_host">localhost:8081</string></map>'
encoded="$(printf '%s' "$prefs" | base64 | tr -d '\n')"
runs='[]'
for trial in 1 2 3; do
	# Every trial owns a new empty app store and therefore the same authorized
	# 512-row corpus at offset zero.
	adb_owned shell pm clear "$PKG" >/dev/null || { write_pending "owned app-data clear failed on trial $trial"; exit 1; }
	adb_owned reverse tcp:8081 tcp:8015 >/dev/null || { write_pending "Metro reverse failed on trial $trial"; exit 1; }
	adb_owned shell "run-as $PKG sh -c 'mkdir -p shared_prefs; printf %s $encoded | base64 -d > shared_prefs/${PKG}_preferences.xml'" >/dev/null || { write_pending "app-scoped Metro host pin failed on trial $trial"; exit 1; }
	adb_owned logcat -c >/dev/null || { write_pending "native readiness log reset failed on trial $trial"; exit 1; }
	trial_url="${PERFORMANCE_URL}\\&catalogPerformanceTrial=$trial"
	adb_owned shell am start -W -a android.intent.action.VIEW -d "$trial_url" "$PKG" >/dev/null || { write_pending "owned Catalog reset failed on trial $trial"; exit 1; }
	catalog_wait_for_native_marker "CATALOG_PERFORMANCE_NATIVE_READY_$trial" 120 || { write_pending "native Catalog readiness marker missing on trial $trial"; exit 1; }
	# Seeding and initial virtualization are setup, outside the judged buffer.
	sleep 6
	adb_owned shell dumpsys gfxinfo "$PKG" reset >/dev/null || { write_pending "native frame reset failed on trial $trial"; exit 1; }
	adb_owned logcat -c >/dev/null || { write_pending "native boundary log reset failed on trial $trial"; exit 1; }
	run_url="${trial_url}\\&catalogPerformanceRun=$trial"
	adb_owned shell am start -W -a android.intent.action.VIEW -d "$run_url" "$PKG" >/dev/null || { write_pending "native Catalog scroll trigger failed on trial $trial"; exit 1; }
	catalog_wait_for_native_marker CATALOG_PERFORMANCE_NATIVE_END 120 || { write_pending "native Catalog scroll end missing on trial $trial"; exit 1; }
	# Let Android finish the trailing frame row before exporting its census.
	sleep 1
	framestats="$(mktemp "${TMPDIR:-/tmp}/catalog-performance-framestats-${trial}.XXXXXX.txt")"
	boundaries="$(mktemp "${TMPDIR:-/tmp}/catalog-performance-boundaries-${trial}.XXXXXX.txt")"
	adb_owned shell dumpsys gfxinfo "$PKG" framestats >"$framestats" || { write_pending "native framestats export failed on trial $trial"; exit 1; }
	adb_owned logcat -d -v monotonic -s ReactNativeJS:I '*:S' >"$boundaries" || { write_pending "native boundary log export failed on trial $trial"; exit 1; }
	parsed="$(node "$FRAMESTATS_PARSER" "$framestats" "$boundaries")" || { write_pending "native framestats invalid on trial $trial; capture=$framestats boundaries=$boundaries"; exit 1; }
	runs="$(node -e 'const runs=JSON.parse(process.argv[1]); const run=JSON.parse(process.argv[2]); runs.push(run); process.stdout.write(JSON.stringify(runs))' "$runs" "$parsed")"
done

node - "$ARTIFACT" "$SOURCE_HEAD" "$runs" "$SERIAL" <<'EOF'
const fs = require("node:fs");
const [path, sourceHead, encodedRuns, serial] = process.argv.slice(2);
const budgetMs = 1000 / 60;
const runs = JSON.parse(encodedRuns).map((run, index) => {
  const mean = run.frameDurationsMs.reduce((sum, value) => sum + value, 0) / run.frameDurationsMs.length;
  return { trial: index + 1, capturedFrameCount: run.capturedFrameCount, sourceFrameCount: run.sourceFrameCount, frameCount: run.frameDurationsMs.length, frameDurationsMs: run.frameDurationsMs, measuredMeanMs: mean, status: Number.isFinite(mean) && mean < budgetMs ? "PASS" : "FAIL" };
});
const frameDurationsMs = runs.flatMap((run) => run.frameDurationsMs);
const measuredMeanMs = frameDurationsMs.reduce((sum, value) => sum + value, 0) / frameDurationsMs.length;
const status = runs.every((run) => run.status === "PASS") && measuredMeanMs < budgetMs ? "PASS" : "FAIL";
const receipt = { story: "4.1", sourceHead, status, target: "Pixel_9_Pro_XL_015", serial, platform: "android", corpusCount: 512, frameCount: frameDurationsMs.length, exclusions: [], frameDurationsMs, measuredMeanMs, budgetMs, runs, command: "scripts/dev/test-e2e.sh catalog-performance", claim: status === "PASS" ? "Native x86_64 development performance only; no representative-ARM or assistive-technology claim." : "No native 60 fps compliance claim." };
fs.writeFileSync(path, `${JSON.stringify(receipt, null, 2)}\n`);
EOF
bash "$REPO_ROOT/scripts/gates/check-catalog-performance.sh" --require-native --receipt "$ARTIFACT" "$REPO_ROOT"
