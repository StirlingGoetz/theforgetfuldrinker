#!/usr/bin/env bash
# Story 3.9 B01 / Epic-3 retro action E3-A2 — the CONSOLIDATED Epic 3 device pass.
# Self-contained (the 2.3/2.4 precedent: no cross-runner refactor), GLOB-EXEMPT
# under scripts/e2e/ (never auto-picked by check-all.sh — needs a device).
#
# Two machine-evidenced arms, one session, in dependency order:
#   B01 (E3-R8, NFR-11) — machine-timed end-to-end capture budget: install →
#       clear owned app data → pin the app-scoped Metro host → force-stop →
#       maestro .maestro/epic3-capture-budget.yaml (open → type → verdict-as-save
#       → catalog landing). The budget GATE lives inside the flow: t0 = the
#       capture form's first paint, t1 = the post-save catalog landing —
#       application-side, tooling excluded by construction (the D-26-1
#       measurement shape; the flow throws a named error at >= 60000 ms).
#       COLD_START_TO_INTERACTIVE_MS (platform Displayed record) and
#       FLOW_HOST_WALL_MS (host clock incl. dev-only bundle delivery) are
#       reported secondaries, never gating.
#   J6 (test-design-epic-3 §J6, risk E3-R3) — device kill/relaunch draft
#       continuity: flow 1 creates a typed + tagged draft on a provisioned
#       device; the runner sleeps past the ≤ 500 ms trailing-edge debounce,
#       force-stops the app (the OS kill), and runs flow 2, which must resume
#       /log/new with both selections restored and the sliders rendered
#       untouched; the runner then greps the uiautomator dump for
#       selected="true" and requires >= 2 (restored chips are SELECTED).
#
# Preconditions (checked FIRST, fail closed + NAMED — never skip, never green):
#   P1 host adb listener + the exact project AVD (ownership: get-state +
#      ro.boot.qemu.avd_name) on $SOCKET.
#   P2 the dev build APK (default android/.../app-debug.apk; $E3_DEVICE_APK).
#   P3 the Metro route (device tcp:8081 -> host tcp:8015) — both flows boot the
#      dev build, which needs the bundle server.
#   P4 Maestro's LOCAL ADB bridge (127.0.0.1:5037) exposes the SAME owned serial
#      (scripts/dev/check-local-project-adb.py) — Maestro mutation is refused
#      without it (the 3.9 named-prerequisite lesson; the bridge is restored
#      contractually, never bypassed).
#
# Device discipline (standing strategy): Project 015 owns ONLY
# $SERIAL/$EXPECTED_AVD; every adb call targets that serial explicitly; the
# shared host ADB lifecycle is never started/stopped/killed here; only this
# app's data is ever cleared (after ownership proof).
#
# Evidence cadence (E2E-economics DR): host-emulator-primary; every green line
# prints its RETAINED capture path (rc + full output + counters). Burn-in
# repeats the full pass N times and exits 0 ONLY if every arm was green in
# EVERY iteration; any precondition failure reds that iteration — never a
# skip-green. Zero-work arms are RED by construction (counters are asserted,
# never assumed).

set -uo pipefail

# The Maestro JVM must run under a UTF-8 locale: frozen user-facing copy contains
# non-ASCII characters ("✓ Saved" = logVerdictSavedMorph, U+2713), and a C/ASCII
# default charset mangles the selector to "? Saved" — the assert then hunts a
# string the UI never renders (observed 2026-09-07: textRegex=? Saved + JVM
# "unmappable characters" artifact paths). Never an app defect; env contract.
export LANG="${E3_DEVICE_LANG:-C.utf8}"
export LC_ALL="${E3_DEVICE_LANG:-C.utf8}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SOCKET="${E3_DEVICE_ADB_SOCKET:-tcp:host.docker.internal:5037}"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
DEVICE_METRO_PORT="8081"
HOST_METRO_PORT="8015"
APK="${E3_DEVICE_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="${E3_DEVICE_PKG:-com.forgetfuldrinker}"
ADB_BUDGET="${E3_DEVICE_ADB_BUDGET:-30}" # per-call adb budget; assigned BEFORE the cleanup registration that consumes it (set -u aborted the former order)
DEV_PREFS="shared_prefs/${PKG}_preferences.xml"
METRO_HOST="localhost:8081"
LOCAL_ADB_PROBE="$REPO_ROOT/scripts/dev/check-local-project-adb.py"
. "$SCRIPT_DIR/lib/device-serial.sh"
. "$SCRIPT_DIR/lib/device-cleanup.sh"
# Placement is resolved dynamically (serials move with AVD start order, founder-ruled
# 2026-09-21); ownership stays by AVD name and is re-proven before every mutation.
SERIAL="$(resolve_owned_serial "$EXPECTED_AVD" "$SOCKET" "$LOCAL_ADB_PROBE")" || {
	echo "PRECONDITION-MISSING: assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET" >&2
	exit 1
}
# Self-cleaning (BMAD test-quality DoD): these arms drive the real capture flow,
# leaving entries and drafts on the owned AVD. Registered before the first
# mutation so every exit path — green, red, or interrupted — restores the
# documented empty-app baseline.
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$EXPECTED_AVD" "$PKG" "epic3 device arms" "$ADB_BUDGET"
B01_FLOW="$REPO_ROOT/.maestro/epic3-capture-budget.yaml"
J6_SETUP_FLOW="$REPO_ROOT/.maestro/epic3-draft-continuity-1-setup.yaml"
J6_RESUME_FLOW="$REPO_ROOT/.maestro/epic3-draft-continuity-2-resume.yaml"
MAESTRO="${E3_DEVICE_MAESTRO:-maestro}"
MAESTRO_TIMEOUT="${E3_DEVICE_MAESTRO_TIMEOUT:-1800}"
DEBOUNCE_SETTLE_S="${E3_DEVICE_DEBOUNCE_SETTLE_S:-2}" # > the 500 ms trailing edge
BURN_IN=1
export ADB_SERVER_SOCKET="$SOCKET"
export ANDROID_SERIAL="$SERIAL"

usage() { echo "usage: $0 [--burn-in N]   (N >= 1; default 1)" >&2; exit 2; }
while [ $# -gt 0 ]; do
	case "$1" in
	--burn-in)
		[ $# -ge 2 ] || usage
		[[ "$2" =~ ^[0-9]+$ ]] && [ "$2" -ge 1 ] || usage
		BURN_IN="$2"
		shift 2
		;;
	-h | --help) usage ;;
	*) usage ;;
	esac
done

fail() { printf 'epic3 device arms refused: %s\n' "$*" >&2; exit 1; }
command -v adb >/dev/null 2>&1 || fail "adb client is unavailable"
command -v curl >/dev/null 2>&1 || fail "curl is unavailable for the Metro readiness probe"
command -v python3 >/dev/null 2>&1 || fail "python3 is unavailable for the Maestro bridge probe"

adb_dev() {
	# The placement can change during a cold boot. Only the two identity
	# probes themselves may bypass the check.
	case "$*" in
		"get-state"|"shell getprop ro.boot.qemu.avd_name") ;;
		*) project_ownership_ok || { echo "$OWNERSHIP_ERROR" >&2; return 1; } ;;
	esac
	ADB_SERVER_SOCKET="$SOCKET" timeout "$ADB_BUDGET" adb -s "$SERIAL" "$@"
}

OWNERSHIP_ERROR=""
project_ownership_ok() {
	local state actual_avd
	state="$(adb_dev get-state 2>/dev/null || true)"
	if [ "$state" != "device" ]; then
		OWNERSHIP_ERROR="assigned AVD $EXPECTED_AVD at $SERIAL is absent or not ready on $SOCKET"
		return 1
	fi
	actual_avd="$(adb_dev shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')"
	if [ "$actual_avd" != "$EXPECTED_AVD" ]; then
		OWNERSHIP_ERROR="assigned serial $SERIAL reports AVD '${actual_avd:-unknown}', expected '$EXPECTED_AVD'"
		return 1
	fi
	OWNERSHIP_ERROR=""
	return 0
}

project_metro_route_ok() {
	local reverse_list
	reverse_list="$(adb_dev reverse --list 2>/dev/null || true)"
	printf '%s\n' "$reverse_list" | awk -v local="tcp:$DEVICE_METRO_PORT" -v remote="tcp:$HOST_METRO_PORT" \
		'$2 == local && $3 == remote { found = 1 } END { exit !found }'
}

# Establish the Metro reverse on the owned serial (idempotent) and prove the
# bundle server is reachable through the host hop.
ensure_metro_route() { # <label>
	local label="$1" metro_status
	metro_status="$(curl --fail --silent --show-error --max-time 5 \
		"http://host.docker.internal:$HOST_METRO_PORT/status" 2>/dev/null || true)"
	[ "$metro_status" = "packager-status:running" ] ||
		fail "$label: Metro is not reachable through host port $HOST_METRO_PORT (start the bundle server; the Windows loopback forward is host-side wiring)"
	adb_dev reverse "tcp:$DEVICE_METRO_PORT" "tcp:$HOST_METRO_PORT" >/dev/null ||
		fail "$label: could not establish tcp:$DEVICE_METRO_PORT -> tcp:$HOST_METRO_PORT"
	project_metro_route_ok ||
		fail "$label: ADB did not report the Metro reverse after setup"
}

preconditions_ok() { # <label>
	local label="$1" missing=0
	project_ownership_ok || {
		echo "PRECONDITION-MISSING: $OWNERSHIP_ERROR; refusing device mutation" >&2
		missing=1
	}
	ensure_metro_route "$label" || missing=1
	[ -f "$APK" ] || {
		echo "PRECONDITION-MISSING: dev build artifact absent — expected a development-build APK at $APK (override with \$E3_DEVICE_APK); the app is dev-build-only (SQLCipher — Expo Go cannot run it)" >&2
		missing=1
	}
	python3 "$LOCAL_ADB_PROBE" --host 127.0.0.1 --port 5037 --serial "$SERIAL" --avd "$EXPECTED_AVD" || {
		echo "PRECONDITION-MISSING: Maestro's local ADB bridge (127.0.0.1:5037) does not expose $EXPECTED_AVD at $SERIAL — Maestro mutation refused (the 3.9 named prerequisite; restore the loopback bridge, never bypass it)" >&2
		missing=1
	}
	return "$missing"
}

need_tool() { # <tool> <arm-label>
	if ! command -v "$1" >/dev/null 2>&1; then
		echo "$2 RED: required host tool '$1' absent — install it on the evidence runner (never a vacuous pass)" >&2
		return 1
	fi
	return 0
}

configure_debug_server_host() { # <arm-label>
	local label="$1" current updated verified b64
	need_tool base64 "$label" || return 1
	if ! current="$(adb_dev shell "run-as $PKG sh -c 'if [ -f $DEV_PREFS ]; then cat $DEV_PREFS; else echo __FD_PREFS_MISSING__; fi'" 2>/dev/null)"; then
		echo "$label RED: could not read the app-scoped debug preferences" >&2
		return 1
	fi
	if [ "$current" = "__FD_PREFS_MISSING__" ]; then
		updated="<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><map><string name=\"debug_http_host\">$METRO_HOST</string></map>"
	else
		updated="$(printf '%s' "$current" | sed "s#<string name=\"debug_http_host\">[^<]*</string>#<string name=\"debug_http_host\">$METRO_HOST</string>#")"
		if ! printf '%s' "$updated" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>"; then
			updated="$(printf '%s' "$updated" | sed "s#</map>#<string name=\"debug_http_host\">$METRO_HOST</string></map>#")"
		fi
	fi
	if ! printf '%s' "$updated" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>"; then
		echo "$label RED: could not route the fresh app instance to Metro at $METRO_HOST" >&2
		return 1
	fi
	# Atomic commit ritual (the 2.4 original): mkdir (pm clear removes the dir),
	# tmp-file write, chmod 600, verify, THEN mv into place, verify again.
	local encoded tmp_prefs
	encoded="$(printf '%s' "$updated" | base64 | tr -d '\n')"
	tmp_prefs="${DEV_PREFS}.tmp.$$"
	adb_dev shell run-as "$PKG" mkdir -p shared_prefs >/dev/null 2>&1 || {
		echo "$label RED: could not create the app-scoped debug preferences directory" >&2
		return 1
	}
	adb_dev shell "run-as $PKG sh -c 'echo $encoded | base64 -d > $tmp_prefs'" >/dev/null 2>&1 || {
		echo "$label RED: could not route the fresh app instance to Metro at $METRO_HOST" >&2
		return 1
	}
	adb_dev shell run-as "$PKG" chmod 600 "$tmp_prefs" >/dev/null 2>&1 || {
		echo "$label RED: could not secure the temporary app-scoped debug preferences" >&2
		return 1
	}
	verified="$(adb_dev shell run-as "$PKG" cat "$tmp_prefs" 2>/dev/null || true)"
	[ "$(printf '%s' "$verified" | grep -o 'name="debug_http_host"' | wc -l | tr -d ' ')" -eq 1 ] \
		&& printf '%s' "$verified" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>" || {
		echo "$label RED: app-scoped Metro host verification failed for $METRO_HOST" >&2
		return 1
	}
	adb_dev shell run-as "$PKG" mv "$tmp_prefs" "$DEV_PREFS" >/dev/null 2>&1 || {
		echo "$label RED: could not atomically commit the app-scoped Metro host" >&2
		return 1
	}
	verified="$(adb_dev shell run-as "$PKG" cat "$DEV_PREFS" 2>/dev/null || true)"
	printf '%s' "$verified" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>" || {
		echo "$label RED: committed app-scoped Metro host verification failed" >&2
		return 1
	}
	echo "$label: app debug server pinned to $METRO_HOST (fresh-AVD safe)"
}

# Maestro invocation with the two-layer ownership gate (host-socket project
# ownership + the LOCAL bridge probe) immediately before every Maestro mutation.
run_maestro() { # <label> <flow> <capture-path>
	local label="$1" flow="$2" cap="$3" rc=0
	project_ownership_ok || {
		echo "$label RED: project AVD ownership lost: $OWNERSHIP_ERROR; refusing Maestro mutation" >&2
		return 1
	}
	python3 "$LOCAL_ADB_PROBE" --host 127.0.0.1 --port 5037 --serial "$SERIAL" --avd "$EXPECTED_AVD" || {
		echo "$label RED: Maestro's local ADB bridge no longer exposes $EXPECTED_AVD at $SERIAL; refusing Maestro mutation" >&2
		return 1
	}
	timeout "$MAESTRO_TIMEOUT" "$MAESTRO" --device "$SERIAL" test "$flow" >"$cap" 2>&1 || rc=$?
	return "$rc"
}

# --- Arm B01 (E3-R8 / NFR-11): machine-timed capture budget. ---------------------
b01_capture_budget() {
	local label="B01-capture-budget" rc=0 clear_ok=0 ms="" t0 t1 elapsed logdump disp sha cleared
	need_tool "$MAESTRO" "$label" || return 1
	[ -f "$B01_FLOW" ] || { echo "$label RED: $B01_FLOW absent (named; never a vacuous pass)" >&2; return 1; }

	# Owned pre-state normalization: install, clear ONLY this app's data, pin the
	# app-scoped Metro host, and STOP — the flow's launch is the true first-ever
	# cold open (first_open_done commits DURING the budgeted flow; no settle boot
	# precedes it; the cold bundle cost is dev-only and is reported as
	# FLOW_HOST_WALL_MS, never charged to the capture budget).
	adb_dev install -r "$APK" >/dev/null 2>&1 || { echo "$label RED: adb install of $APK failed (transport fault — named)" >&2; return 1; }
	cleared="$(adb_dev shell pm clear "$PKG" 2>/dev/null | tr -d '\r')" || { echo "$label RED: could not reset the owned app state" >&2; return 1; }
	[ "$cleared" = "Success" ] || { echo "$label RED: owned app-state reset was not acknowledged (got '${cleared:-empty}')" >&2; return 1; }
	configure_debug_server_host "$label" || return 1
	adb_dev shell "am force-stop $PKG" >/dev/null 2>&1 || { echo "$label RED: force-stop before the budgeted flow failed (named)" >&2; return 1; }

	sha="$(sha256sum "$APK" | cut -d' ' -f1)"
	local tmpdir cap
	tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/e3a2-b01.XXXXXX")"
	cap="$tmpdir/b01-maestro.log"
	clear_ok=0
	if adb_dev logcat -c >/dev/null 2>&1; then clear_ok=1; else
		echo "$label RED: the logcat buffer clear FAILED — COLD_START_TO_INTERACTIVE_MS will NOT be produced for this run (D-26-1 shape; the flow still runs and gates the budget)" >&2
	fi
	t0="$(date +%s%3N)"
	run_maestro "$label" "$B01_FLOW" "$cap" || rc=$?
	t1="$(date +%s%3N)"
	elapsed=$((t1 - t0))
	if [ "$clear_ok" -eq 1 ]; then
		logdump="$(adb_dev logcat -d ActivityTaskManager:I ActivityManager:I '*:S' 2>/dev/null || true)"
		grep -E "START u0 .*cmp=${PKG}/|Displayed ${PKG}/" <<<"${logdump:-}" >>"$cap" 2>/dev/null || true
		disp="$(grep -m1 "Displayed ${PKG}/" <<<"${logdump:-}" || true)"
		if [[ "$disp" =~ \+([0-9]+)s([0-9]+)ms ]]; then
			ms=$((BASH_REMATCH[1] * 1000 + BASH_REMATCH[2]))
		elif [[ "$disp" =~ \+([0-9]+)ms ]]; then
			ms=$((BASH_REMATCH[1]))
		fi
		[[ "${ms:-}" =~ ^[0-9]+$ ]] && echo "COLD_START_TO_INTERACTIVE_MS=${ms}" >>"$cap"
	fi
	if [ "$rc" -eq 0 ]; then
		if [ ! -s "$cap" ]; then
			echo "$label RED: maestro rc=0 but the run captured NO output artifact (named; never a green on an uncaptured run)" >&2
			rm -rf "$tmpdir"
			return 1
		fi
		# The budget GATE lives inside the flow (runScript throw on >= 60000 ms;
		# the bracket starts at the capture form first paint and ends at the
		# post-save catalog landing — application-side, tooling excluded by
		# construction, the D-26-1 measurement shape). The runner EXTRACTS the
		# machine counter (cap file first, then Maestro's debug bundle log);
		# an absent counter on a green rc is a NAMED red — never an unmeasured
		# green. FLOW_HOST_WALL_MS is REPORTED, never gating: it includes the
		# dev-only cold boot + Metro bundle delivery (a production install
		# bundles its JS; observed ~80 s of pure first-bundle delivery).
		local cap_ms="" bundle_log l0 l1 h1 m1 s1 x1 h2 m2 s2 x2 sec1 sec2
		cap_ms="$(grep -oE 'CAPTURE_END_TO_END_MS=[0-9]+' "$cap" 2>/dev/null | tail -1 | cut -d= -f2 || true)"
		if [ -z "${cap_ms:-}" ] && bundle_log="$(ls -t "${HOME:-/root}"/.maestro/tests/*/epic3-capture-budget/logs/maestro.log 2>/dev/null | head -1)" && [ -n "${bundle_log:-}" ]; then
			# Maestro's debug bundle stamps EVERY step completion (HH:MM:SS.mmm).
			# The app-side bracket = the delta between the two evalScript stamps
			# (t0 = capture form first paint + JS stamp, t1 = post-save catalog
			# landing + JS stamp) — machine-produced from Maestro's own record,
			# within milliseconds of the in-flow Date.now() values.
			l0="$(grep -m1 'Run output.capture_t0 = Date.now() COMPLETED' "$bundle_log" 2>/dev/null || true)"
			l1="$(grep -m1 'Run output.capture_t1 = Date.now() COMPLETED' "$bundle_log" 2>/dev/null || true)"
			if [[ "${l0:-}" =~ ^([0-9]{2}):([0-9]{2}):([0-9]{2})\.([0-9]{3})[[:space:]] ]]; then
				h1=${BASH_REMATCH[1]} m1=${BASH_REMATCH[2]} s1=${BASH_REMATCH[3]} x1=${BASH_REMATCH[4]}
			fi
			if [[ "${l1:-}" =~ ^([0-9]{2}):([0-9]{2}):([0-9]{2})\.([0-9]{3})[[:space:]] ]]; then
				h2=${BASH_REMATCH[1]} m2=${BASH_REMATCH[2]} s2=${BASH_REMATCH[3]} x2=${BASH_REMATCH[4]}
				sec1=$((10#$h1 * 3600 + 10#$m1 * 60 + 10#$s1))
				sec2=$((10#$h2 * 3600 + 10#$m2 * 60 + 10#$s2))
				[ "$sec2" -lt "$sec1" ] && sec2=$((sec2 + 86400)) # midnight rollover
				cap_ms=$(((sec2 - sec1) * 1000 + 10#$x2 - 10#$x1))
				echo "CAPTURE_END_TO_END_MS=${cap_ms}" >>"$cap" # extracted from Maestro's per-step stamps
			fi
		fi
		if [ -z "${ms:-}" ]; then
			echo "$label RED: maestro rc=0 but COLD_START_TO_INTERACTIVE_MS was NOT produced (clear_ok=$clear_ok, unparseable platform record) — a green capture without its machine counter is a contract violation (D-26-1 shape); capture RETAINED: $cap" >&2
			return 1
		fi
		if [ -z "${cap_ms:-}" ]; then
			echo "$label RED: maestro rc=0 but CAPTURE_END_TO_END_MS was NOT produced (console.log counter absent from the capture and the debug bundle) — a green capture without its machine counter is a contract violation (D-26-1 shape); capture RETAINED: $cap" >&2
			return 1
		fi
		echo "$label GREEN: open → type → verdict-as-save → catalog landing ran to completion under the NFR-11 budget (flow-internal gate held) — CAPTURE_END_TO_END_MS=${cap_ms} (< 60000; application-side bracket: capture form first paint → post-save catalog landing) + COLD_START_TO_INTERACTIVE_MS=${ms} (platform Displayed record) + FLOW_HOST_WALL_MS=${elapsed} (reported, non-gating: includes the dev-only cold boot + Metro first-bundle delivery); APK sha256=${sha:0:16}; capture (rc + full output + counters — RETAINED for the close packet): $cap"
		return 0
	fi
	[ "$rc" -eq 124 ] && echo "$label RED: the maestro run hit the named ${MAESTRO_TIMEOUT}s budget (wedged device/flow; named); capture RETAINED: $cap" >&2 ||
		echo "$label RED: maestro flow FAILED — the run exited $rc; the capture-budget path is NOT proven; capture RETAINED: $cap" >&2
	printf '%s\n' "$(cat "$cap")" | tail -8 >&2
	return 1
}

# --- Arm J6 (test-design-epic-3 §J6): device kill/relaunch draft continuity. -----
j6_draft_continuity() {
	local label="J6-draft-continuity" rc1=0 rc2=0 selected=0 tmpdir cap1 cap2 dump
	need_tool "$MAESTRO" "$label" || return 1
	[ -f "$J6_SETUP_FLOW" ] || { echo "$label RED: $J6_SETUP_FLOW absent (named)" >&2; return 1; }
	[ -f "$J6_RESUME_FLOW" ] || { echo "$label RED: $J6_RESUME_FLOW absent (named)" >&2; return 1; }
	# Pre-state: provisioned by B01 (marker + one entry, NO draft). The setup flow
	# asserts the catalog landing itself — never assumed here.
	adb_dev shell "am force-stop $PKG" >/dev/null 2>&1 || true
	tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/e3a2-j6.XXXXXX")"
	cap1="$tmpdir/j6-setup-maestro.log"
	cap2="$tmpdir/j6-resume-maestro.log"
	run_maestro "$label" "$J6_SETUP_FLOW" "$cap1" || rc1=$?
	if [ "$rc1" -ne 0 ]; then
		echo "$label RED: draft-creation flow FAILED (exit $rc1) — the draft payload was not established; capture RETAINED: $cap1" >&2
		printf '%s\n' "$(cat "$cap1")" | tail -8 >&2
		return 1
	fi
	[ -s "$cap1" ] || { echo "$label RED: setup flow rc=0 but captured NO output (named)" >&2; return 1; }
	# Trailing-edge debounce (<= 500 ms) settle, then the OS kill.
	sleep "$DEBOUNCE_SETTLE_S"
	adb_dev shell "am force-stop $PKG" >/dev/null 2>&1 || { echo "$label RED: the OS kill (force-stop) failed (named)" >&2; return 1; }
	sleep 1
	# BOUNDED resume-launch retry (max 2 attempts, each RECORDED — never a blind
	# loop): the resume is a read-only mount (the draft row survives relaunches),
	# and a dev-build cold boot can wedge once on the Metro/dev-client handshake
	# (observed 2026-09-07: a 120 s white-screen with no Displayed record, no JS
	# error, no crash; the immediate manual relaunch painted in 3.7 s with the
	# draft restored — the same environmental-flake class 3.6 recorded). A green
	# from attempt 2 says so, verbatim, in the receipt; attempt-1's capture is
	# retained either way.
	local resume_attempts=0
	while [ "$resume_attempts" -lt 2 ]; do
		resume_attempts=$((resume_attempts + 1))
		rc2=0
		run_maestro "$label" "$J6_RESUME_FLOW" "$cap2" || rc2=$?
		[ "$rc2" -eq 0 ] && break
		[ "$resume_attempts" -lt 2 ] || break
		echo "$label: resume-launch attempt 1 FAILED (exit $rc2) — retrying ONCE after a fresh force-stop (bounded, recorded; the draft row is untouched by a read-only resume)" >&2
		adb_dev shell "am force-stop $PKG" >/dev/null 2>&1 || true
		sleep 2
	done
	if [ "$rc2" -ne 0 ]; then
		echo "$label RED: resume flow FAILED after the OS kill/relaunch (exit $rc2; attempts=$resume_attempts) — byte-for-byte draft resume NOT proven on-device; captures RETAINED: $cap2 (+ attempt 1 above)" >&2
		printf '%s\n' "$(cat "$cap2")" | tail -8 >&2
		return 1
	fi
	[ -s "$cap2" ] || { echo "$label RED: resume flow rc=0 but captured NO output (named)" >&2; return 1; }
	# Allocate and clean up in one remote shell. Reused process IDs must
	# never grant ownership over a previous run's file.
	if ! dump="$(adb_dev shell '
		remote=$(mktemp /sdcard/fd-journal.XXXXXXXX) || exit 1
		trap "rm -f \"$remote\" || exit 1" EXIT
		uiautomator dump "$remote" >/dev/null && cat "$remote"
	')"; then
		echo "$label RED: fresh hierarchy capture or cleanup failed" >&2
		return 1
	fi
	selected="$(grep -o 'selected="true"' <<<"${dump:-}" | wc -l | tr -d ' ')"
	printf '%s' "$dump" >"$tmpdir/window_dump.bin"
	if [ "${selected:-0}" -lt 2 ]; then
		echo "$label RED: the restored chips are not SELECTED in the accessibility tree (selected=\"true\" count=${selected:-0}, required >= 2) — presence without selected state is not a restored draft; dump RETAINED: $tmpdir/window_dump.bin" >&2
		return 1
	fi
	echo "$label GREEN: OS kill → relaunch restored Journal on /log/new (resume-launch attempts=${resume_attempts}, every attempt recorded) — type, Palate, afterfeel and length restored AND selected (selected=\"true\" count=${selected}, required >= 2), sliders rendered untouched (endpoint labels asserted by the flow); captures (RETAINED): $cap1 + $cap2 + $tmpdir/window_dump.bin"
	return 0
}

# --- Burn-in driver. -------------------------------------------------------------
attempted=0
failed=0
green_iterations=0
for iter in $(seq 1 "$BURN_IN"); do
	[ "$BURN_IN" -gt 1 ] && printf 'epic3 device arms: iteration %s/%s\n' "$iter" "$BURN_IN"
	iter_failed=0
	if ! preconditions_ok "epic3-device-arms"; then
		echo "epic3 device arms: RED — preconditions missing; iteration $iter aborted (never a skip-green)" >&2
		attempted=$((attempted + 2))
		failed=$((failed + 2))
		continue
	fi
	# Dependency order: B01 provisions the device state J6's setup flow assumes.
	b01_capture_budget
	b01_rc=$?
	attempted=$((attempted + 1))
	if [ "$b01_rc" -ne 0 ]; then
		failed=$((failed + 1))
		iter_failed=1
		echo "epic3 device arms: J6 blocked-by-dependency after B01 red (recorded as a failed attempt — the consolidated pass is one session; never a silent skip)" >&2
		attempted=$((attempted + 1))
		failed=$((failed + 1))
	else
		j6_draft_continuity
		j6_rc=$?
		attempted=$((attempted + 1))
		if [ "$j6_rc" -ne 0 ]; then
			failed=$((failed + 1))
			iter_failed=1
		fi
	fi
	[ "$iter_failed" -eq 0 ] && green_iterations=$((green_iterations + 1))
done

echo "epic3 device arms: burn-in summary: iterations=$BURN_IN green=$green_iterations arms-attempted=$attempted arms-failed=$failed"
run_registered_owned_device_cleanup
if [ "$failed" -gt 0 ]; then
	echo "epic3 device arms: RED — $failed arm attempt(s) failed; green evidence requires the host emulator run (E2E-economics DR)" >&2
	exit 1
fi
echo "epic3 device arms: PASS — arms-attempted=$attempted arms-failed=0 (vacuity-visible counters: a zero-attempt run is never a pass)"
exit 0
