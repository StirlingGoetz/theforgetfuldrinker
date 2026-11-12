#!/usr/bin/env bash
# Identity-suggestion device arm (2026-11-12; founder-requested device proof of the
# landed identity-correction fix).
#
# WHAT THIS PROVES, ON THE REAL OWNED AVD (no Maestro — this environment has none;
# adb + `uiautomator dump` only):
#
#   1. a custom maker typed through the sheet's Other path is saved and becomes an
#      own-record suggestion for the NEXT pour;
#   2. correcting ONE of two pours that share a maker keeps that maker selectable
#      (a live pour still uses it) and adds the corrected spelling;
#   3. correcting the LAST pour that uses it removes the old maker from the sheet —
#      the ABSENCE assertion is the whole defect report, so it is asserted as
#      strictly as the presence one;
#   4. closing the distillery sheet takes its keyboard with it (2026-11-12 device
#      defect: an orphaned IME covered the pinned verdict bar, so the save tap
#      typed into the keyboard instead of saving).
#
# Dismissal, ownership, and settle discipline (party-mode consensus, 2026-11-12):
# the serial is resolved dynamically every run (serials move with AVD start order);
# ownership is re-proven before EVERY mutation (`ro.boot.qemu.avd_name`); the shared
# cleanup lib is registered BEFORE the first mutation so every exit path restores
# the documented empty-app baseline; every transition takes a FRESH dump (a stale
# hierarchy can hide an off-screen row); and every failure names what it saw.
set -uo pipefail
export LANG="${IDENTITY_DEVICE_LANG:-C.utf8}"
export LC_ALL="${IDENTITY_DEVICE_LANG:-C.utf8}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SOCKET="${IDENTITY_DEVICE_ADB_SOCKET:-tcp:host.docker.internal:5037}"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
DEVICE_METRO_PORT="8081"
HOST_METRO_PORT="8015"
METRO_HOST="localhost:8081"
APK="${IDENTITY_DEVICE_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="${IDENTITY_DEVICE_PKG:-com.forgetfuldrinker}"
DEV_PREFS="shared_prefs/${PKG}_preferences.xml"
LOCAL_ADB_PROBE="$REPO_ROOT/scripts/dev/check-local-project-adb.py"
UI_NODE_HELPER="$SCRIPT_DIR/lib/ui-node.py"
METRO_STATUS_URL="${IDENTITY_DEVICE_METRO_STATUS_URL:-http://127.0.0.1:8081/status}"
ADB_BUDGET="${IDENTITY_DEVICE_ADB_BUDGET:-30}" # per-call adb budget in seconds; assigned BEFORE the cleanup registration consumes it
UI_BUDGET="${IDENTITY_DEVICE_UI_BUDGET:-20}"    # per-transition settle budget
BOOT_BUDGET="${IDENTITY_DEVICE_BOOT_BUDGET:-240}" # first paint incl. the dev bundle fetch
ORIGINAL_MAKER="Grendalough"
CORRECTED_MAKER="Glendalough"
LABEL="identity-suggestion device arm"

usage() { echo "usage: $0   (no arguments; env knobs: IDENTITY_DEVICE_*)" >&2; exit 2; }
[ $# -eq 0 ] || usage

. "$SCRIPT_DIR/lib/device-serial.sh"
. "$SCRIPT_DIR/lib/device-cleanup.sh"

# --- contract-socket adb (never an ambient ADB_SERVER_SOCKET) -----------------
adb_dev() {
	ADB_SERVER_SOCKET="$SOCKET" timeout "$ADB_BUDGET" adb -s "$SERIAL" "$@"
}

OWNERSHIP_ERROR=""
project_ownership_ok() {
	local state actual_avd attempt
	# The shared ADB bridge can blip (a re-attached transport resets its id). A
	# transient miss is retried a bounded number of times; a genuinely foreign or
	# absent placement still fails, so ownership proof never weakens.
	for attempt in 1 2 3; do
		state="$(adb_dev get-state 2>/dev/null || true)"
		if [ "$state" = "device" ]; then
			actual_avd="$(adb_dev shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')"
			if [ "$actual_avd" = "$EXPECTED_AVD" ]; then
				OWNERSHIP_ERROR=""
				return 0
			fi
			OWNERSHIP_ERROR="assigned serial $SERIAL reports AVD '${actual_avd:-unknown}', expected '$EXPECTED_AVD'"
		else
			OWNERSHIP_ERROR="assigned AVD $EXPECTED_AVD at $SERIAL is absent or not ready on $SOCKET"
		fi
		sleep 1
	done
	return 1
}

red() {
	if [ -n "${DUMP_FILE:-}" ] && [ -s "$DUMP_FILE" ]; then
		cp "$DUMP_FILE" "${TMPDIR:-/tmp}/fd-identity-last-failure.xml" 2>/dev/null &&
			echo "$LABEL: last captured screen saved to ${TMPDIR:-/tmp}/fd-identity-last-failure.xml" >&2
	fi
	echo "$LABEL RED: $*" >&2
	exit 1
}
ok() { echo "  ok: $*"; }
section() { echo; echo "== $*"; }

# Every mutation goes through this wrapper: the owned AVD is re-proven first, so a
# recycled serial (another project's emulator now holding the placement) is never
# typed into, installed on, cleared, or launched.
adb_owned() {
	project_ownership_ok || red "project AVD ownership lost: $OWNERSHIP_ERROR; refusing device operation"
	adb_dev "$@"
}

# --- preconditions (fail closed + NAMED; a missing precondition is a RED) ------
preconditions() {
	echo "== preconditions"
	for tool in adb python3 curl base64; do
		command -v "$tool" >/dev/null 2>&1 || red "required host tool '$tool' is absent"
	done
	project_ownership_ok || red "PRECONDITION-MISSING: $OWNERSHIP_ERROR"
	echo "  ok: owned AVD $EXPECTED_AVD resolved to $SERIAL (ro.boot.qemu.avd_name verified)"
	[ -f "$APK" ] || red "PRECONDITION-MISSING: dev build artifact absent ($APK) — build it with expo prebuild + gradlew assembleDebug"
	echo "  ok: dev build artifact present ($APK)"
	local status
	status="$(curl --fail --silent --show-error --max-time 5 "$METRO_STATUS_URL" 2>/dev/null || true)"
	[ "$status" = "packager-status:running" ] ||
		red "PRECONDITION-MISSING: Metro is not serving $METRO_STATUS_URL (got '${status:-no answer}') — start the app's bundler before the device arm"
	echo "  ok: Metro reachable at $METRO_STATUS_URL"
	[ -f "$UI_NODE_HELPER" ] || red "PRECONDITION-MISSING: UI dump reader absent ($UI_NODE_HELPER)"
}

# --- UI plumbing ---------------------------------------------------------------
DUMP_FILE=""
dump_ui() {
	local remote="/sdcard/fd-identity-${BASHPID}.xml" attempt
	rm -f "$DUMP_FILE"
	for attempt in 1 2 3; do
		if adb_dev shell "uiautomator dump $remote >/dev/null && cat $remote" 2>/dev/null |
			tr -d '\r' >"$DUMP_FILE" && [ -s "$DUMP_FILE" ]; then
			return 0
		fi
		sleep 1
	done
	rm -f "$DUMP_FILE"
	return 1
}

ui_find() { # <center|count> <label> [options...]
	local cmd="$1" label="$2"
	shift 2
	python3 "$UI_NODE_HELPER" "$cmd" "$DUMP_FILE" "$label" "$@"
}

wait_for() { # <label> [options...] — bounded, fresh dump every poll
	local label="$1" deadline=$((SECONDS + UI_BUDGET))
	shift
	while [ "$SECONDS" -lt "$deadline" ]; do
		if dump_ui && ui_find count "$label" "$@" >/dev/null 2>&1; then
			return 0
		fi
		sleep 1
	done
	red "timed out after ${UI_BUDGET}s waiting for '$label' (last screen captured at $DUMP_FILE)"
}

wait_for_or_capture_confirm() { # <label> — <label> or the dirty-draft confirmation
	local label="$1" deadline=$((SECONDS + UI_BUDGET))
	while [ "$SECONDS" -lt "$deadline" ]; do
		if dump_ui; then
			ui_find count "$label" >/dev/null 2>&1 && return 0
			ui_find count "Discard this entry?" >/dev/null 2>&1 && return 1
		fi
		sleep 1
	done
	red "timed out after ${UI_BUDGET}s waiting for '$label' (last screen captured at $DUMP_FILE)"
}

tap_label() { # <label> [options...] — fresh dump, one settle retry, then a named red
	local label="$1" pos
	shift
	dump_ui || red "could not capture a UI dump while looking for '$label'"
	if ! pos="$(ui_find center "$label" "$@")"; then
		sleep 2
		dump_ui || red "could not capture a UI dump while looking for '$label'"
		pos="$(ui_find center "$label" "$@")" || red "'$label' is not on screen (fresh dumps, 2 attempts)"
	fi
	# shellcheck disable=SC2086
	adb_owned shell input tap $pos >/dev/null || red "tapping '$label' at $pos failed"
}

assert_rows() { # <label> <expected> <why> [options...]
	local label="$1" expected="$2" why="$3" actual
	shift 3
	dump_ui || red "could not capture a UI dump to assert: $why"
	actual="$(ui_find count "$label" "$@" 2>/dev/null || true)"
	actual="${actual:-0}"
	[ "$actual" -eq "$expected" ] ||
		red "assertion failed: $why — expected ${expected} row(s) for '$label', saw ${actual} (dump: $DUMP_FILE)"
	ok "$why ('$label' rows: $actual)"
}

ime_shown() { adb_dev shell dumpsys input_method 2>/dev/null | grep -q 'mInputShown=true'; }

assert_keyboard_closed() { # <why> — bounded; an orphaned IME is the 2026-11-12 defect
	local why="$1" attempt
	for attempt in 1 2 3 4 5 6; do
		ime_shown || {
			ok "keyboard closed after $why"
			return 0
		}
		sleep 1
	done
	red "the keyboard stayed open after $why — an orphaned IME covers the pinned save bar"
}

dismiss_keyboard() { # <why> — Back while the IME is up is consumed by the IME
	local why="$1"
	ime_shown || red "the keyboard was expected to be open while $why (the field tap missed)"
	adb_owned shell input keyevent 4 >/dev/null || red "dismissing the keyboard after $why failed"
	assert_keyboard_closed "$why"
}

type_text() { # <text>
	local escaped="${1// /%s}"
	adb_owned shell input text "$escaped" >/dev/null || red "typing '$1' failed"
	sleep 1
}

replace_field_text() { # <value> <clear-keypresses>
	adb_owned shell input keyevent 123 >/dev/null # caret to the end
	adb_owned shell "for i in \$(seq 1 $2); do input keyevent 67; done" >/dev/null || red "clearing the field failed"
	type_text "$1"
}

# --- device provisioning -------------------------------------------------------
pin_metro_host() {
	local xml encoded current
	xml='<?xml version="1.0" encoding="utf-8" standalone="yes" ?><map><string name="debug_http_host">'"$METRO_HOST"'</string></map>'
	encoded="$(printf '%s' "$xml" | base64 | tr -d '\n')"
	adb_owned shell run-as "$PKG" mkdir -p shared_prefs >/dev/null || red "could not create the app's preference directory"
	adb_owned shell "run-as $PKG sh -c 'echo $encoded | base64 -d > $DEV_PREFS'" >/dev/null ||
		red "could not write the app-scoped Metro host preference"
	current="$(adb_owned shell run-as "$PKG" cat "$DEV_PREFS" 2>/dev/null | tr -d '\r')"
	case "$current" in
	*"<string name=\"debug_http_host\">$METRO_HOST</string>"*) ok "app-scoped Metro host pinned to $METRO_HOST" ;;
	*) red "the app-scoped Metro host preference did not take (read back: '${current:-empty}')" ;;
	esac
}

provision() {
	section "provision (fresh app data, owned AVD only)"
	adb_owned install -r -t "$APK" >/dev/null 2>&1 || red "installing the dev build failed ($APK)"
	ok "dev build installed"
	local cleared
	cleared="$(adb_owned shell pm clear "$PKG" 2>/dev/null | tr -d '\r')"
	[ "$cleared" = "Success" ] || red "owned app-state reset was not acknowledged (got '${cleared:-empty}')"
	ok "app data cleared (documented empty-app baseline)"
	pin_metro_host
	adb_owned reverse "tcp:$DEVICE_METRO_PORT" "tcp:$HOST_METRO_PORT" >/dev/null || red "adb reverse mapping failed"
	ok "device tcp:$DEVICE_METRO_PORT -> host tcp:$HOST_METRO_PORT"
	adb_owned shell am force-stop "$PKG" >/dev/null 2>&1 || true
	adb_owned shell am start -n "$PKG/.MainActivity" >/dev/null 2>&1 || red "launching $PKG failed"
	ensure_capture
}

ensure_capture() { # bounded first paint (the dev bundle must arrive from Metro)
	local deadline=$((SECONDS + BOOT_BUDGET))
	while [ "$SECONDS" -lt "$deadline" ]; do
		if dump_ui; then
			if ui_find count "What kind of spirit?" >/dev/null 2>&1; then
				ok "capture form painted"
				return 0
			fi
			if ui_find count "Your Record" >/dev/null 2>&1; then
				tap_label "Log a pour"
				wait_for "What kind of spirit?"
				ok "capture form painted"
				return 0
			fi
		fi
		sleep 2
	done
	red "the app never painted the capture form within ${BOOT_BUDGET}s (dev bundle fetch from Metro failed?)"
}

# --- the flow ------------------------------------------------------------------
open_distillery_sheet() {
	tap_label "Choose distillery or brand" --contains
	wait_for "Close distillery choices"
}

close_distillery_sheet() { tap_label "Close distillery choices" --anchor top-left; }

exit_capture() { # leaves /log/new for the catalog, whatever the draft state
	tap_label "Discard entry"
	if wait_for_or_capture_confirm "Your Record"; then
		return 0
	fi
	tap_label "discard" --ignore-case
	wait_for "Your Record"
}

pour_custom_maker() {
	section "pour 1 — custom maker '$ORIGINAL_MAKER' through the Other path"
	tap_label "Irish"
	open_distillery_sheet
	tap_label "Other" --min-width 600
	wait_for "Other distillery or brand"
	type_text "$ORIGINAL_MAKER"
	close_distillery_sheet
	assert_keyboard_closed "closing the distillery sheet"
	assert_rows "$ORIGINAL_MAKER" 1 "the custom maker is carried into the field"
	tap_label "Save entry as Liked"
	wait_for "Your Record"
	assert_rows "$ORIGINAL_MAKER, Liked, Irish, Ireland" 1 "the first pour landed in the catalog" --contains
}

pour_from_suggestion() {
	section "pour 2 — the maker typed in pour 1 is offered for the next pour"
	tap_label "Log a pour"
	wait_for "What kind of spirit?"
	tap_label "Irish"
	open_distillery_sheet
	assert_rows "$ORIGINAL_MAKER" 1 "the sheet offers the maker saved in pour 1" --min-width 600
	tap_label "$ORIGINAL_MAKER" --min-width 600
	assert_rows "$ORIGINAL_MAKER" 1 "the selected maker is carried into the field"
	tap_label "Save entry as Liked"
	wait_for "Your Record"
	assert_rows "$ORIGINAL_MAKER, Liked, Irish" 2 "both pours carry the maker" --contains
}

correct_maker() { # <catalog-row-contains> <new-value>
	local row="$1" value="$2"
	tap_label "$row" --contains
	wait_for "Logged" --contains
	tap_label "Edit"
	wait_for "Save"
	tap_label "Distillery or brand"
	replace_field_text "$value" 24
	dismiss_keyboard "typing the corrected maker"
	assert_rows "$value" 1 "the edit field holds the corrected maker"
	tap_label "Save"
	wait_for "Logged" --contains
	assert_rows "$value" 1 "the detail re-read shows the corrected maker"
	tap_label "Back"
	wait_for "Your Record"
}

partial_census() {
	section "census after one correction — the old maker is still in use"
	tap_label "Log a pour"
	wait_for "What kind of spirit?"
	open_distillery_sheet
	assert_rows "$CORRECTED_MAKER" 1 "the corrected maker is offered" --min-width 600
	assert_rows "$ORIGINAL_MAKER" 1 "the old maker is retained while a pour still uses it" --min-width 600
	close_distillery_sheet
	exit_capture
}

final_census() {
	section "census after the last correction — the old maker must be GONE"
	tap_label "Log a pour"
	wait_for "What kind of spirit?"
	open_distillery_sheet
	assert_rows "$CORRECTED_MAKER" 1 "the corrected maker appears exactly once" --min-width 600
	assert_rows "$ORIGINAL_MAKER" 0 "the old maker is gone (no pour uses it any more)" --min-width 600
	close_distillery_sheet
	exit_capture
}

# --- run ------------------------------------------------------------------------
# Placement is resolved dynamically (serials move with AVD start order, founder-ruled
# 2026-09-21) BEFORE any adb call: ownership stays by AVD name and is re-proven per call.
SERIAL="$(resolve_owned_serial "$EXPECTED_AVD" "$SOCKET" "$LOCAL_ADB_PROBE")" ||
	red "PRECONDITION-MISSING: assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET"
if [ -z "$SERIAL" ]; then
	red "PRECONDITION-MISSING: no plain emulator placement text (got '$SERIAL'); pass an explicit plain serial via \$PROJECT_ANDROID_SERIAL"
fi
export ADB_SERVER_SOCKET="$SOCKET"
preconditions

WORK_DIR="$(mktemp -d "${TMPDIR:-/tmp}/fd-identity-arm.XXXXXX")"
DUMP_FILE="$WORK_DIR/ui.xml"
# The restore trap is registered BEFORE the first mutation (installed AVD + app data
# are this run's to restore), then chained with the scratch-directory cleanup so no
# exit path — green, red, or interrupted — leaks a dirty device or a stray dump.
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$EXPECTED_AVD" "$PKG" "$LABEL" "$ADB_BUDGET"
trap 'rm -rf "$WORK_DIR"; run_registered_owned_device_cleanup' EXIT
echo "== $LABEL ($EXPECTED_AVD at $SERIAL)"

provision
pour_custom_maker
pour_from_suggestion
# Both pours were captured with the same type, so the type cascade seeded the same
# origin and their catalog rows read identically. The catalog lists newest activity
# first and the row selector taps the FIRST match, so the first correction edits the
# newest pour and the second edits the one that is still holding the old maker.
correct_maker "$ORIGINAL_MAKER, Liked, Irish" "$CORRECTED_MAKER"
partial_census
correct_maker "$ORIGINAL_MAKER, Liked, Irish" "$CORRECTED_MAKER"
final_census

echo
echo "PASS: identity-suggestion device arm — a custom maker survives its first correction and disappears once the last pour using it is corrected; the sheet's keyboard no longer outlives the sheet."
