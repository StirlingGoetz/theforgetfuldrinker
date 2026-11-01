#!/usr/bin/env bash
# Story 2.4 — L3 shell cold-start arms (test-design-story-2-4.md §A L3 + §H TD-7/TD-10).
# SELF-CONTAINED (the 2.3 precedent: no cross-story refactor of run-store-native-arms.sh),
# GLOB-EXEMPT under scripts/e2e/ (NOT auto-picked by check-all.sh — needs a device).
# One script holds the three native arms; the devcontainer run is RED by NAMED
# PRECONDITION (host adb listener / dev build absent) — the honest ATDD red; green
# evidence is produced on Stirling's host emulator (E2E-economics DR: host-
# emulator-primary, zero Actions minutes). CI wiring = one ADDITIVE step in
# mobile-e2e.yml (dispatch + weekly, never PR-gated, continue-on-error until 6a
# hardens the CI runtime) — DEV-side wiring this step names in docs/ci-cd.md, not builds.
#
# Preconditions (checked FIRST before ANY arm; fail closed and NAMED, loop §3
# no-false-green #1 — never skip, never green, never a vacuous pass):
#   P1 host adb listener — the host-side adb-over-TCP listener / attached device
#      (devcontainer has no host).      => PRECONDITION-MISSING: assigned AVD ... absent or not ready
#   P2 dev build artifact — a dev-build APK with the shell wired ($SHELL_COLD_OPEN_APK
#      override; default android/.../app-debug.apk). => PRECONDITION-MISSING: dev build artifact absent
#   P3 (C3 arm ONLY, sub-precondition) — the dev build resolves the forgetfuldrinker://
#      scheme (the deep-link arm).       => PRECONDITION-MISSING: scheme deep-link unresolved
#   P4 (C1 + C2 arms, device STATE) — by the time the arm's
#      FLOW LAUNCH executes, the device is NOT a first-ever state: the first_open_done
#      marker (D-24-1) is committed and no draft row holds. A fresh install's FIRST
#      launch is a first-ever open — the pinned launch table routes it to /log/new
#      (no (tabs) chrome: no Catalog/Palate labels, no ⚙) and a back from there has
#      no catalog to return to (the boot replaced the root) — so the flows' asserted
#      catalog landing is unreachable from an un-provisioned device BY CONTRACT. The
#      marker lives in the SQLCipher-encrypted DB. Local smoke normalizes P4 after
#      exact ownership proof by clearing only this app's data, then uses its settle
#      boot to commit the marker before the measured launch. This removes retained
#      drafts and makes repeated local runs independent. Full C1/C2 retain their
#      existing externally provisioned-state contract: satisfied by provisioning, not probed.
#
# Arms (each body runs only after BOTH P1+P2 hold; C1 + C2 additionally require the
# P4 device state; C3 additionally requires P3):
#   C1 shell-smoke flow (AC3 + FR-1 cold-open): run the REAL .maestro/shell-smoke.yaml
#      (TD-5) — local mode clears app state before the settle boot; the measured cold
#      open lands directly on the resulting P4-provisioned landing (no wall, no
#      splash, no spinner surface), bottom bar visible, full step chain (launch →
#      chrome → ＋ → log/new → back → catalog⇄palate → ⚙ → settings → back). The flow
#      green IS the FR-1 cold-open integrity proof + AC3 the flow is real. The arm
#      force-stops after its settle boot, so the flow's launch is a true cold start
#      from the provisioned pre-state (a warm foreground of the settle boot's landing
#      would not re-execute the launch routing). Story 2.6 (D-26-1): this arm also
#      emits COLD_START_TO_INTERACTIVE_MS=<ms> — MACHINE-PRODUCED from the platform's own
#      cold-start record (see the timing-arm block below) — into the captured output AND on the green line.
#   C2 airplane-mode cold start + 4-route walk (AC2 And / NFR-3): setAirplaneMode enabled
#      (Maestro 2.8.0 NATIVE — verified at design TD-7; Android-only; iOS/web pass-through
#      no-op) → the arm force-stops the app → launchApp COLD start at zero connectivity →
#      interactive on the catalog tab (the P4-provisioned landing) → walk the FOUR
#      UI-reachable routes with current body/heading checkpoints: log/new, Catalog's
#      Your Record immediately after Discard entry and before Palate, Palate, Settings,
#      then a distinct Your Record after Settings → Back (the design-pinned chain
#      TD-5/§H restored in full: ＋ → log/new → Discard entry → Palate → Catalog →
#      ⚙ → settings → Back, every step reachable from the provisioned pre-state — the step-7 EC-1
#      repair: the shipped flow asserted the catalog labels on a first-ever landing and
#      tapped a Settings door that only the (tabs) header carries, infeasible from
#      every device state) → setAirplaneMode disabled. Counters: routes_walked (>= 4),
#      airplane_confirmed; a body that ran zero walk steps is RED naming the emptiness.
#      Fallback channel (adb airplane_mode_on + broadcast) is recorded in output when the
#      native command is unavailable (R-005) — substitution is never silent.
#   C3 scheme-URI entry deep-link (P2 optional, TD-8): cold-start the app on the
#      forgetfuldrinker://entry/<FIXT-id> scheme URI => the single-doorway not-found
#      placeholder detail renders natively. Sub-precondition P3 named; on E2 flakiness
#      => NAMED finding + deferral to 4.5 (R-012), never a silent skip.
#
# Selection: the default runs C1/C2/C3. --smoke-only runs C1 alone for the local
# host-AVD smoke path. Burn-in repeats the selected set N times and exits 0 ONLY
# if every selected arm was green in EVERY iteration (flake accounting); any
# missing precondition (or arm red) fails that iteration — never skip-green.
#
# HOST-EMULATOR GREEN CAPTURE OBLIGATION (the step-7 EC-2 repair; the 2.3
# device-side-observable discipline restored — a passing flow must never red on a
# console-text shape the repo never evidenced; the L3 counters grep-ed Maestro
# CONSOLE TEXT with patterns no tracked green-run capture ever pinned):
# every C1/C2 counter is MACHINE-PRODUCED. EXPECTED side: counted from the FLOW
# ARTIFACT the run executes (the assert-step lines of the file — counted, never
# console-guessed; zero asserts in the artifact = a NAMED vacuity red). ACTUAL side:
# the run's EXIT CODE (Maestro's machine contract: rc 0 = every step, including every
# assert, succeeded; non-zero = a step failed; rc 124 = the named per-run budget) +
# the CAPTURED RUN OUTPUT the arm writes itself to a private mktemp dir — a green rc
# with an absent/empty capture artifact is a NAMED red (absent artifact = named red,
# never a console-text guess). THE HOST-EMULATOR GREEN RUN MUST CAPTURE:
#   (a) the flow's exit code (0),
#   (b) the full run output — the arm writes it itself and prints the capture path on
#       the GREEN line; attach that file to the close packet's evidence,
#   (c) the flow file the run executed (tracked .maestro/shell-smoke.yaml for C1;
#       the generated temp flow path for C2 — printed on the line).
# Story 2.6 (D-26-1) — the extended C1 TIMING ARM: COLD_START_TO_INTERACTIVE_MS=<ms> is a
# MACHINE-PRODUCED counter whose counting starts at the APPLICATION, not the tooling: it is the
# platform's own activity-launch measurement (ActivityTaskManager's `Displayed` reading for the
# package, taken from the device logcat — launch dispatch → first interactive frame), so harness/
# JVM/driver wall time around the maestro run is outside the bracket by construction. Never a
# console-text guess, per the green-capture obligation above. The app is force-stopped and the
# logcat buffer cleared before maestro starts (the clear is FAIL-CLOSED: a failed clear reds NAMED
# and the counter is NOT produced — the record stays provably this launch's), so the flow's first
# action IS a true cold start and its Displayed record provably this launch's — this is the committed
# measurement shape validated by scripts/gates/check-cold-start-budget.{sh,mjs}. Target metadata
# classifies a non-representative capture as development diagnostic evidence; `--release` accepts only
# representative ARM evidence below the 2000 ms strict budget. A non-numeric clock
# channel makes the counter NAMED red on that run — a green capture without its machine counter is a
# contract violation, never an unmeasured green.
# A per-run timeout (default 1800 s, override $SHELL_COLD_OPEN_MAESTRO_TIMEOUT) makes
# a wedged device a NAMED red, never a hung weekly CI step.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
# Host-wiring knob (like $SHELL_COLD_OPEN_APK): override the adb-over-TCP contract socket
# if the bridge endpoint differs; defaulted to the 1.3 devcontainer host bridge.
SOCKET="${SHELL_COLD_OPEN_ADB_SOCKET:-tcp:host.docker.internal:5037}"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
LOCAL_ADB_PROBE="$REPO_ROOT/scripts/dev/check-local-project-adb.py"
. "$SCRIPT_DIR/lib/device-serial.sh"
. "$SCRIPT_DIR/lib/device-cleanup.sh"
DEVICE_METRO_PORT="8081"
HOST_METRO_PORT="8015"
APK="${SHELL_COLD_OPEN_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="${SHELL_COLD_OPEN_PKG:-com.forgetfuldrinker}"
DEV_PREFS="shared_prefs/${PKG}_preferences.xml"
METRO_HOST="localhost:8081"
FLOW="$REPO_ROOT/.maestro/shell-smoke.yaml"      # TD-5 pinned name (DEV step-5 artifact)
SCHEME="forgetfuldrinker"
MAESTRO="${SHELL_COLD_OPEN_MAESTRO:-maestro}"
MAESTRO_TIMEOUT="${SHELL_COLD_OPEN_MAESTRO_TIMEOUT:-1800}" # named per-run budget (a wedged device reds, never hangs the weekly step)
BURN_IN=1
SMOKE_ONLY=0

usage() { echo "usage: $0 [--smoke-only] [--burn-in N]   (default: C1/C2/C3; --smoke-only: C1)" >&2; exit 2; }
while [ $# -gt 0 ]; do
	case "$1" in
		--smoke-only) SMOKE_ONLY=1; shift ;;
		--burn-in) [ $# -ge 2 ] || usage; [[ "$2" =~ ^[0-9]+$ ]] && [ "$2" -ge 1 ] || usage; BURN_IN="$2"; shift 2 ;;
		-h | --help) usage ;;
		*) usage ;;
	esac
done

# Story 2.6 Task 3 (C-2/R-001 bounded remediation; design B5 + spec §Standing obligation): the
# per-call adb budget is now an ENV KNOB with the default PRESERVED (= 30 — behavior-inert until set,
# house-knob pattern beside $SHELL_COLD_OPEN_ADB_SOCKET). The hard-coded `timeout 30` was C-2's measured
# root cause at the 2.5 close (36.05/46.76 s streamed pushes over the bridge vs the 30 s cap — no env
# override existed there; verification-story-2-5.md §C-2). A generous value (e.g. =120) lets a slow
# bridge transfer complete instead of wedging the arm mid-push. The P1–P4 discipline lines are unchanged.
ADB_BUDGET="${SHELL_COLD_OPEN_ADB_BUDGET:-30}" # per-call adb budget in seconds; default 30 preserved
# Contract-socket adb wrapper — never trusts an ambient ADB_SERVER_SOCKET for gating.
adb_dev() {
	local call_budget="$ADB_BUDGET" remaining
	if [ -n "${COLD_START_PAINT_DEADLINE:-}" ]; then
		remaining=$((COLD_START_PAINT_DEADLINE - SECONDS))
		[ "$remaining" -gt 0 ] || return 124
		if [ "$call_budget" -le 0 ] || [ "$call_budget" -gt "$remaining" ]; then call_budget="$remaining"; fi
	fi
	ADB_SERVER_SOCKET="$SOCKET" timeout "$call_budget" adb -s "$SERIAL" "$@"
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
}

project_metro_route_ok() {
	local reverse_list
	reverse_list="$(adb_dev reverse --list 2>/dev/null || true)"
	printf '%s\n' "$reverse_list" | awk -v local="tcp:$DEVICE_METRO_PORT" -v remote="tcp:$HOST_METRO_PORT" \
		'$2 == local && $3 == remote { found = 1 } END { exit !found }'
}

require_project_ownership() {
	local label="$1"
	project_ownership_ok || {
		echo "$label RED: project AVD ownership lost: $OWNERSHIP_ERROR; refusing device operation" >&2
		return 1
	}
	if [ "$SMOKE_ONLY" -eq 1 ] && ! project_metro_route_ok; then
		echo "$label RED: project Metro route lost; expected device tcp:$DEVICE_METRO_PORT -> host tcp:$HOST_METRO_PORT" >&2
		return 1
	fi
}

adb_owned() {
	local label="$1"
	shift
	require_project_ownership "$label" || return 1
	adb_dev "$@"
}

require_local_maestro_ownership() {
	local label="$1"
	[ "$SMOKE_ONLY" -eq 1 ] || return 0
	python3 "$LOCAL_ADB_PROBE" --host 127.0.0.1 --port 5037 \
		--serial "$SERIAL" --avd "$EXPECTED_AVD" || {
		echo "$label RED: Maestro's local ADB bridge no longer exposes $EXPECTED_AVD at $SERIAL; refusing Maestro mutation" >&2
		return 1
	}
}

configure_debug_server_host() { # <arm-label>
	local label="$1" current updated encoded verified pref_count map_count open_map_count tmp_prefs
	need_tool base64 "$label" || return 1
	if ! current="$(adb_owned "$label" shell "run-as $PKG sh -c 'if [ -f $DEV_PREFS ]; then cat $DEV_PREFS; else echo __FD_PREFS_MISSING__; fi'" 2>/dev/null)"; then
		echo "$label RED: could not read the app-scoped debug preferences" >&2
		return 1
	fi
	if [ "$current" = "__FD_PREFS_MISSING__" ]; then
		updated="<?xml version=\"1.0\" encoding=\"utf-8\" standalone=\"yes\" ?><map><string name=\"debug_http_host\">$METRO_HOST</string></map>"
	else
		map_count="$(printf '%s' "$current" | grep -o '</map>' | wc -l | tr -d ' ')"
		open_map_count="$(printf '%s' "$current" | grep -oE '<map([[:space:]]|>)' | wc -l | tr -d ' ')"
		pref_count="$(printf '%s' "$current" | grep -o 'name="debug_http_host"' | wc -l | tr -d ' ')"
		if [ "$open_map_count" -ne 1 ] || [ "$map_count" -ne 1 ] || [ "$pref_count" -gt 1 ]; then
			echo "$label RED: app debug preferences have an ambiguous XML shape; refusing to replace $DEV_PREFS" >&2
			return 1
		fi
	fi
	if [ "${pref_count:-0}" -eq 1 ]; then
		printf '%s' "$current" | grep -qE '<string name="debug_http_host">[^<]*</string>' || {
			echo "$label RED: app debug preferences contain an unsupported debug_http_host entry" >&2
			return 1
		}
		updated="$(printf '%s' "$current" | sed "s#<string name=\"debug_http_host\">[^<]*</string>#<string name=\"debug_http_host\">$METRO_HOST</string>#")"
	elif [ "$current" != "__FD_PREFS_MISSING__" ]; then
		updated="$(printf '%s' "$current" | sed "s#</map>#<string name=\"debug_http_host\">$METRO_HOST</string></map>#")"
	fi
	encoded="$(printf '%s' "$updated" | base64 | tr -d '\n')"
	tmp_prefs="${DEV_PREFS}.tmp.$$"
	adb_owned "$label" shell run-as "$PKG" mkdir -p shared_prefs >/dev/null 2>&1 || {
		echo "$label RED: could not create the app-scoped debug preferences directory" >&2
		return 1
	}
	adb_owned "$label" shell "run-as $PKG sh -c 'echo $encoded | base64 -d > $tmp_prefs'" >/dev/null 2>&1 || {
		echo "$label RED: could not route the fresh app instance to Metro at $METRO_HOST" >&2
		return 1
	}
	adb_owned "$label" shell run-as "$PKG" chmod 600 "$tmp_prefs" >/dev/null 2>&1 || {
		echo "$label RED: could not secure the temporary app-scoped debug preferences" >&2
		return 1
	}
	verified="$(adb_owned "$label" shell run-as "$PKG" cat "$tmp_prefs" 2>/dev/null || true)"
	[ "$(printf '%s' "$verified" | grep -o 'name="debug_http_host"' | wc -l | tr -d ' ')" -eq 1 ] \
		&& printf '%s' "$verified" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>" || {
		echo "$label RED: app-scoped Metro host verification failed for $METRO_HOST" >&2
		return 1
	}
	adb_owned "$label" shell run-as "$PKG" mv "$tmp_prefs" "$DEV_PREFS" >/dev/null 2>&1 || {
		echo "$label RED: could not atomically commit the app-scoped Metro host" >&2
		return 1
	}
	verified="$(adb_owned "$label" shell run-as "$PKG" cat "$DEV_PREFS" 2>/dev/null || true)"
	printf '%s' "$verified" | grep -qF "<string name=\"debug_http_host\">$METRO_HOST</string>" || {
		echo "$label RED: committed app-scoped Metro host verification failed" >&2
		return 1
	}
	echo "$label: app debug server pinned to $METRO_HOST (fresh-AVD safe)"
}

need_tool() { # <tool> <arm-label> — named host-tool precondition (arm-internal).
	if ! command -v "$1" >/dev/null 2>&1; then
		echo "$2 RED: required host tool '$1' absent — install it on the host evidence runner (never a vacuous pass)" >&2
		return 1
	fi
	return 0
}

# P1 + P2 preconditions (checked FIRST in every arm; fail closed + NAMED). Returns 1 if
# ANY is missing (a missing precondition is a RED, never a skip).
preconditions_ok() {
	local missing=0
	# P1: the exact project AVD must be attached and ready before any mutation.
	if command -v adb >/dev/null 2>&1; then
		project_ownership_ok || { echo "PRECONDITION-MISSING: $OWNERSHIP_ERROR; refusing device mutation" >&2; missing=1; }
		if [ "$SMOKE_ONLY" -eq 1 ] && ! project_metro_route_ok; then
			echo "PRECONDITION-MISSING: expected device tcp:$DEVICE_METRO_PORT -> host tcp:$HOST_METRO_PORT is absent; refusing device mutation" >&2
			missing=1
		fi
	else
		echo "PRECONDITION-MISSING: assigned AVD unavailable — adb client not installed" >&2
		missing=1
	fi
	# P2: the dev build artifact (APK) this arm installs and cold-boots.
	if [ ! -f "$APK" ]; then
		echo "PRECONDITION-MISSING: dev build artifact absent — expected a development-build APK at $APK (override with \$SHELL_COLD_OPEN_APK); the app is dev-build-only (SQLCipher — Expo Go cannot run it)" >&2
		missing=1
	fi
	return "$missing"
}

# P3 (C3 only, sub-precondition): the dev build resolves the deep-link scheme.
scheme_resolves() {
	local label="$1" activity
	if [ ! -f "$APK" ]; then
		echo "$label: PRECONDITION-MISSING: scheme deep-link unresolved — dev build artifact absent, cannot probe $SCHEME://" >&2
		return 1
	fi
	activity="$(adb_owned "$label" shell "cmd package resolve-activity --brief $SCHEME:// 2>/dev/null | tail -1" | tr -d '\r' || true)"
	if [ -z "$activity" ]; then
		echo "$label: PRECONDITION-MISSING: scheme deep-link unresolved — $SCHEME:// is not handled by the dev build (the $PKG scheme anchor is missing); named (R-012: deferral to 4.5), never a vacuous pass" >&2
		return 1
	fi
	echo "$label: scheme resolved to $activity (P3 sub-precondition holds)"
	return 0
}

# Install the dev build + cold-boot it (settles the JS runtime so the boot composition
# has run). Fails NAMED on each transport fault.
fresh_ui_dump() {
	local label="$1" remote="/sdcard/forgetfuldrinker-paint-${BASHPID}-${RANDOM}-${RANDOM}.xml" dump
	# Each attempt names only its own capture. Failed dump/read cannot return an
	# old hierarchy. The remote EXIT trap cleans this exact path on normal exit.
	if ! dump="$(adb_owned "$label" shell "trap 'rm -f $remote' EXIT; rm -f $remote && uiautomator dump $remote >/dev/null && cat $remote" 2>/dev/null)"; then
		return 1
	fi
	printf '%s' "$dump" | tr -d '\r'
}

wait_for_settle_paint() {
	local label="$1" budget="$2" initial="$3" started="$SECONDS" remaining dump=""
	[[ "$budget" =~ ^[1-9][0-9]*$ ]] && [[ "$initial" =~ ^[0-9]+$ ]] || return 2
	local COLD_START_PAINT_DEADLINE=$((SECONDS + budget))
	if [ "$initial" -gt "$budget" ]; then initial="$budget"; fi
	sleep "$initial"
	while [ "$SECONDS" -lt "$COLD_START_PAINT_DEADLINE" ]; do
		if dump="$(fresh_ui_dump "$label")" &&
			printf '%s' "$dump" | grep -E '(text|content-desc)="(Catalog|Palate|What kind of spirit\?)"' >/dev/null; then
			[ "$SECONDS" -lt "$COLD_START_PAINT_DEADLINE" ] || break
			printf '%s: settle-boot painted a pinned landing string after %ss — the bundle cache is proven hot for the arm flow relaunch\n' "$label" "$((SECONDS - started))"
			return 0
		fi
		remaining=$((COLD_START_PAINT_DEADLINE - SECONDS))
		[ "$remaining" -gt 0 ] || break
		if [ "$remaining" -gt 3 ]; then remaining=3; fi
		sleep "$remaining"
	done
	echo "$label RED: the settle boot never painted a pinned landing string within ${budget}s (cold-boot transport stall — JS bundle cache unproven; named, never a silent warm-guess)" >&2
	return 1
}

install_and_boot() { # <arm-label>
	local label="$1" activity cleared
	if [ ! -f "$APK" ]; then echo "$label RED: dev build artifact absent ($APK)" >&2; return 1; fi
	if ! adb_owned "$label" install -r "$APK" >/dev/null 2>&1; then
		echo "$label RED: adb install of $APK failed (transport fault — named)" >&2; return 1
	fi
	if [ "$SMOKE_ONLY" -eq 1 ]; then
		cleared="$(adb_owned "$label" shell pm clear "$PKG" 2>/dev/null | tr -d '\r')" || {
			echo "$label RED: could not reset the owned app state before local smoke" >&2
			return 1
		}
		if [ "$cleared" != "Success" ]; then
			echo "$label RED: owned app-state reset was not acknowledged (got '${cleared:-empty}')" >&2
			return 1
		fi
		configure_debug_server_host "$label" || return 1
	fi
	activity="$(adb_owned "$label" shell "cmd package resolve-activity --brief $PKG 2>/dev/null | tail -1" | tr -d '\r' || true)"
	if [ -z "$activity" ]; then echo "$label RED: launcher activity for $PKG unresolvable (named)" >&2; return 1; fi
	adb_owned "$label" shell "am force-stop $PKG" >/dev/null 2>&1 || true
	if ! adb_owned "$label" shell "am start -n $activity" >/dev/null 2>&1; then
		echo "$label RED: cold boot of $activity failed (named)" >&2; return 1
	fi
	# Settle, PAINT-VERIFIED (bounded): the arms' own flows cold-relaunch the app, so the
	# JS bundle cache must be HOT by the time install_and_boot returns — an unpainted
	# settle boot was the root of the bare-window stall class (burn-in iter-2 C2 RED;
	# the 18:0x C1/C2 first-assert REDs on a post-11h-idle Metro cache). Marker = any
	# pinned string the device can show: the catalog landing OR the launch-table
	# landing (log/new copy — the normalized local first open, P4 by contract). The poll
	# can only DEFER a verdict, never invent one; a device that never paints inside
	# the budget REDs naming the cold-boot transport.
	# (Founder directive, same wave as the flow-level extendedWaitUntil arms: the test
	# waits longer — here by baking a proven-painted bundle, not by stretching asserts.)
	wait_for_settle_paint "$label" 120 8
}

# Enable + verify airplane mode; prefers the Maestro-NATIVE setAirplaneMode command
# (2.8.0, verified TD-7), falls back to `cmd connectivity airplane-mode enable`
# (the channel the shell may actually drive on the current host image — the legacy
# settings+broadcast channel is DENIED there: SecurityException, radios stay up),
# then the legacy adb settings+broadcast channel; every substitution is RECORDED
# in output (R-005 — never silent). Returns 1 if no channel succeeds.
airplane_on() { # <arm-label>
	local label="$1"
	# native channel: the flow-level command is exercised in the C2 flow; here we probe
	# the device state to confirm the toggle took effect.
	if adb_owned "$label" shell "settings get global airplane_mode_on" 2>/dev/null | tr -d '\r' | grep -q '^1$'; then
		echo "$label: airplane mode confirmed ON (native setAirplaneMode channel held)"
		return 0
	fi
	# fallback channel 1 (recorded): `cmd connectivity airplane-mode enable` — the
	# channel that takes effect on this host image (API-37-class): the shell MAY
	# drive it, while the legacy `am broadcast AIRPLANE_MODE` is denied
	# (SecurityException uid=2000 — settings bit flips but radios stay up, so a
	# put+broadcast "confirmation" would green a NOT-actually-offline device).
	if adb_owned "$label" shell "cmd connectivity airplane-mode enable" >/dev/null 2>&1; then
		if adb_owned "$label" shell "settings get global airplane_mode_on" 2>/dev/null | tr -d '\r' | grep -q '^1$'; then
			echo "$label: airplane mode confirmed ON via cmd-connectivity fallback — the native setAirplaneMode channel was unavailable; SUBSTITUTION RECORDED (R-005)"
			return 0
		fi
	fi
	# fallback channel 2 (recorded): settings write + sticky-broadcast, only if the
	# channels above are absent (legacy hosts that still permit the shell broadcast).
	if adb_owned "$label" shell "settings put global airplane_mode_on 1" >/dev/null 2>&1 && adb_owned "$label" shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true >/dev/null 2>&1; then
		if adb_owned "$label" shell "settings get global airplane_mode_on" 2>/dev/null | tr -d '\r' | grep -q '^1$'; then
			echo "$label: airplane mode confirmed ON via ADB fallback (settings put + broadcast) — the native setAirplaneMode channel was unavailable; SUBSTITUTION RECORDED (R-005)"
			return 0
		fi
	fi
	echo "$label RED: airplane mode could not be confirmed on (native + cmd-connectivity + adb fallback all failed) — NFR-3 zero-connectivity arm cannot run (named, never a vacuous pass)" >&2
	return 1
}

# Restore airplane mode off (idempotent; run in trap so a red arm leaves the host clean).
airplane_off() {
	adb_owned "airplane-cleanup" shell "cmd connectivity airplane-mode disable" >/dev/null 2>&1 || true
	adb_owned "airplane-cleanup" shell "settings put global airplane_mode_on 0" >/dev/null 2>&1 || true
	adb_owned "airplane-cleanup" shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state false >/dev/null 2>&1 || true
	return 0
}

# --- Arm C1: the real shell flow (AC3 + FR-1 cold-open integrity). --------------
# Counters are MACHINE-PRODUCED (the step-7 EC-2 repair; header captures block):
# expected = the flow ARTIFACT's assert-step count (file-counted; the tracked
# .maestro flow — never a console-text shape); actual = the run's EXIT CODE (rc 0 =
# every step, incl. every assert, succeeded) + the CAPTURED run output (the arm
# writes it; an absent capture on a green rc is a NAMED red).
c1_shell_flow() {
	local label="C1-shell-flow"
	need_tool "$MAESTRO" "$label" || return 1
	[ -f "$FLOW" ] || { echo "$label RED: $FLOW absent (DEV step-5 artifact) — the AC3 real flow does not exist yet (named; never a vacuous pass)" >&2; return 1; }
	install_and_boot "$label" || return 1
	# The flow's launch must be a COLD start from the P4-provisioned pre-state:
	# the settle boot above completed (local mode first cleared app data, and that
	# first-ever open committed first_open_done, D-24-1); stop the app so launchApp is a true
	# restart, not a warm foreground of the settle boot's landing.
	if ! adb_owned "$label" shell "am force-stop $PKG" >/dev/null 2>&1; then
		echo "$label RED: force-stop before the flow launch failed (named) — the flow would warm-foreground the settle boot's landing, not cold-start from the provisioned pre-state" >&2
		return 1
	fi
	local tmpdir cap steps_expected rc=0 ms="" clear_ok=0 logdump disp
	tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/fd24-c1-flow.XXXXXX")"
	cap="$tmpdir/c1-maestro.log"
	steps_expected="$(grep -cE '^- *(assertVisible|assertNotVisible):' "$FLOW")"
	if [ "${steps_expected:-0}" -le 0 ]; then
		rm -rf "$tmpdir"
		echo "$label RED: the flow artifact asserts ZERO user-facing strings — a flow that checks no copy is a vacuous pass, named (loop §3 #2; never green)" >&2
		return 1
	fi
	# Story 2.6 (D-26-1) timing arm: MACHINE-PRODUCED ms counter for the cold start itself —
	# counting starts at the APPLICATION, not the tooling. The bracket is the platform's own
	# activity-launch record from the device logcat (ActivityTaskManager's Displayed reading for
	# $PKG = launch dispatch → first interactive frame), so harness/JVM/driver overhead around the
	# maestro run is outside the measurement by construction. Never console-text guessed: the
	# buffer is cleared right before the run and the clear is FAIL-CLOSED (F-TR-1) — a failed clear
	# reds NAMED and the counter is NOT produced for that run, because a failed clear leaves the
	# settle boot's stale Displayed line readable and it would parse into a valid-looking value,
	# so the record stays provably this launch's; a missing/unparseable platform record also reds.
	clear_ok=0
	if adb_owned "$label" logcat -c >/dev/null 2>&1; then
		clear_ok=1
	else
		echo "$label RED: the logcat buffer clear FAILED so the platform launch record cannot be provably scoped to this launch — COLD_START_TO_INTERACTIVE_MS is NOT produced, never an unmeasured green (D-26-1); the maestro flow still runs and gates AC3 functionally" >&2
	fi
	require_project_ownership "$label" || return 1
	require_local_maestro_ownership "$label" || return 1
	timeout "$MAESTRO_TIMEOUT" "$MAESTRO" --device "$SERIAL" test "$FLOW" >"$cap" 2>&1 || rc=$?
	if [ "$clear_ok" -eq 1 ]; then
		logdump="$(adb_owned "$label" logcat -d ActivityTaskManager:I ActivityManager:I '*:S' 2>/dev/null || true)"
		grep -E "START u0 .*cmp=${PKG}/|Displayed ${PKG}/" <<<"${logdump:-}" >>"$cap" 2>/dev/null || true
		disp="$(grep -m1 "Displayed ${PKG}/" <<<"${logdump:-}" || true)"
		if [[ "$disp" =~ \+([0-9]+)s([0-9]+)ms ]]; then
			ms=$((BASH_REMATCH[1] * 1000 + BASH_REMATCH[2]))
		elif [[ "$disp" =~ \+([0-9]+)ms ]]; then
			ms=$((BASH_REMATCH[1]))
		fi
		if [[ "${ms:-}" =~ ^[0-9]+$ ]]; then
			echo "COLD_START_TO_INTERACTIVE_MS=${ms}" >>"$cap"
		else
			echo "$label RED: the platform's Displayed launch record for $PKG is ABSENT or unparseable from the device logcat — COLD_START_TO_INTERACTIVE_MS NOT produced; a green capture without its machine counter would be a contract violation, so this run names it red (D-26-1)" >&2
		fi
	fi
	if [ "$rc" -eq 0 ]; then
		if [ ! -s "$cap" ]; then
			echo "$label RED: maestro rc=0 but the run captured NO output artifact — the capture channel is broken (named; never a green on an uncaptured run)" >&2
			rm -rf "$tmpdir"
			return 1
		fi
		if [ -z "${ms:-}" ]; then
			echo "$label RED: maestro rc=0 but COLD_START_TO_INTERACTIVE_MS was NOT produced — the timing arm's machine counter is part of the green-capture contract (D-26-1); never a green on an unmeasured run" >&2
			rm -rf "$tmpdir"
			return 1
		fi
		echo "$label GREEN: the real $FLOW ran to completion — maestro rc=0 gates EVERY step, so all $steps_expected asserted strings held (expected counted from the flow artifact; never a console-text guess); cold open on the P4-provisioned landing, chrome + ＋/⚙ navigation exercised (AC3 + FR-1 cold-open); COLD_START_TO_INTERACTIVE_MS=${ms} (platform-measured cold start — counting starts at the application's launch record, tooling overhead excluded by construction; the committed measurement record shape for the D-26-1 budget gate); green-run CAPTURE (rc + full output incl. the counter line — RETAINED for the close packet): $cap"
		return 0
	fi
	if [ "$rc" -eq 124 ]; then
		echo "$label RED: the maestro run hit the named $MAESTRO_TIMEOUT s budget (a wedged device/flow — named, never a silent hang); capture RETAINED: $cap" >&2
		printf '%s\n' "$(cat "$cap")" | tail -8 >&2
		return 1
	fi
	echo "$label RED: maestro flow FAILED — the run exited $rc; AC3/FR-1 cold-open NOT proven. P4 NAMED DIAGNOSIS (EC-3): if the failing asserts are the Catalog/Palate labels (the flow's first asserts), the device sat on the /log/new landing — a first-ever (fresh install) or draft-resume device BY the pinned launch table: a P4/marker-state event (provision with one completed cold start, re-run), NOT a cold-open defect. capture RETAINED: $cap" >&2
	printf '%s\n' "$(cat "$cap")" | tail -8 >&2
	return 1
}

# --- Arm C2: airplane-mode cold start + the 4 UI-reachable route walk. ----------
# PRE-STATE (P4, named): the flow's launch executes on a NOT-first-ever device — the
# first_open_done marker committed (by the arm's own completed settle boot on a fresh
# device, D-24-1, or by prior device use) and no draft row — whose pinned-table
# landing is the CATALOG tab; a first-ever or draft-resume device lands on /log/new,
# where the walk's first asserts have no target BY CONTRACT (the red names P4).
# The flow is a SELF-CONTAINED Maestro artifact generated here (the C2 arm owns it):
# airplane on → the arm force-stops the app → launchApp COLD start at zero
# connectivity → interactive on the catalog tab → walk the FOUR UI-reachable routes
# (catalog, palate, log/new, settings) with current body/heading checks, including
# exactly one Catalog Your Record checkpoint after Discard entry and before Palate,
# then a distinct Your Record checkpoint after Settings → Back. The design-pinned
# chain TD-5/§H runs in full (＋ → log/new → Discard entry → Palate → Catalog →
# ⚙ → settings → Back); the discard returns the empty form to the tabs before the
# flow taps the tabs-owned Settings door. Counters
# MACHINE-PRODUCED (EC-2 repair): routes_walked = the
# generated ARTIFACT's assert count (file-counted, gate >= 4), actual = the run's exit
# code (rc 0 = EVERY step, incl. every assert, succeeded) + the captured run output —
# a body that walked zero walk steps is RED naming the emptiness (loop §3 #2), and a
# green rc with no capture artifact is a NAMED red (never a console-text guess).
c2_airplane_walk() {
	local label="C2-airplane"
	need_tool "$MAESTRO" "$label" || return 1
	install_and_boot "$label" || return 1
	airplane_on "$label" || { airplane_off; return 1; }
	trap 'airplane_off' RETURN
	if ! adb_owned "$label" shell "am force-stop $PKG" >/dev/null 2>&1; then
		echo "$label RED: force-stop before the zero-connectivity cold boot failed (named) — a warm launch would not prove the AC2-And cold start" >&2
		airplane_off
		return 1
	fi
	# the C2 airplane walk flow (4 UI-reachable routes; each asserts its current body/heading
	# line). A private artifact OUTSIDE the repo (never pollutes .maestro/ or git
	# status); the temp dir is RETAINED (the capture is evidence; /tmp self-cleans).
	local tmpdir tmp
	tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/fd24-airplane-walk.XXXXXX")"
	tmp="$tmpdir/airplane-walk.yaml"
	cat > "$tmp" <<'EOF'
# Story 2.4 L3 C2 — airplane-mode COLD start at zero connectivity + the FOUR
# UI-reachable routes, generated by run-shell-cold-start-arms.sh (the flow is the
# arm's own temp artifact, never tracked). Pre-state (P4): the device is not-first-
# ever (first_open_done committed by the arm's settle boot or prior use; no draft
# row) — the pinned launch table's landing is the CATALOG tab, from which every step
# below is reachable; a fresh (first-ever) or draft-resume device lands on /log/new
# BY CONTRACT, where the first asserts have no target (the arm names that red P4,
# never a cold-start defect). setAirplaneMode is the Maestro-native channel (pinned
# 2.8.0, TD-7); the arm's adb fallback is recorded in its output if unavailable.
# extendedWaitUntil after launchApp: the offline first-paint latency arm. At zero
# connectivity the dev client's first paint out-waits the default assert budget on
# this bridge image when the post-install JS cache is cold (packager unreachable —
# named flake, burn-in iter-2 RED on a bare pre-RN boot surface; measured offline
# warm-cache interactive boot ~8–16s). Founder directive: the test WAITS LONGER.
# The command is fail-only (it exits early the instant the text appears and REDs if
# the shell never lands inside the budget); the assertVisible below stays the gate
# — strictness unchanged, nothing masked.
appId: com.forgetfuldrinker
---
- setAirplaneMode: enabled
- launchApp
- extendedWaitUntil:
    visible: "Catalog"
    timeout: 120000
- assertVisible: "Catalog"
- assertVisible: "Palate"
- tapOn: "Log a pour"
- assertVisible: "What kind of spirit?"
- tapOn: "Discard entry"
# CHECKPOINT: catalog-after-discard
- assertVisible: "Your Record"
- tapOn: "Palate"
  # Story 5.1 C2-fix re-pin: the 2.4 placeholder body this line asserted is TOMBSTONED
  # (replaced by the copy-free derivePalate recompute harness — on this flow's cleared
  # pre-state the derived result renders no visible text). Mirrors the C1-arm re-pin in
  # .maestro/shell-smoke.yaml; the first positive palate copy is 5.2's frozen-copy surface.
- assertNotVisible: "Your palate takes shape from your logged pours."
- tapOn: "Catalog"
- tapOn: "Settings"
  # Story 7.1 close re-pin: the 2.4 settings placeholder body this line asserted is
  # TOMBSTONED (replaced by the real State A/B automatic-backup body). On this flow's
  # cleared pre-state the settings screen renders State A ("Protect your record").
  # Mirrors the C1-arm re-pin in .maestro/shell-smoke.yaml; the first positive settings
  # copy is 7.1's frozen-copy surface.
- assertVisible: "Protect your record"
- tapOn: "Back"
# CHECKPOINT: catalog-after-settings-back
- assertVisible: "Your Record"
- setAirplaneMode: disabled
EOF
	local cap routes_walked rc=0
	cap="$tmpdir/c2-maestro.log"
	# expected (the flow ARTIFACT — machine-produced input; zero = named vacuity red).
	routes_walked="$(grep -cE '^- *(assertVisible|assertNotVisible):' "$tmp")"
	if [ "${routes_walked:-0}" -lt 4 ]; then
		echo "$label RED: the generated flow carries ${routes_walked:-0} route asserts (< 4) — the four UI-reachable routes must each carry a functional assert (named emptiness, loop §3 #2)" >&2
		airplane_off
		return 1
	fi
	require_project_ownership "$label" || { airplane_off; return 1; }
	timeout "$MAESTRO_TIMEOUT" "$MAESTRO" --device "$SERIAL" test "$tmp" >"$cap" 2>&1 || rc=$?
	if [ "$rc" -eq 0 ]; then
		if [ ! -s "$cap" ]; then
			echo "$label RED: maestro rc=0 but the run captured NO output artifact — the capture channel is broken (named; never a green on an uncaptured run)" >&2
			airplane_off
			return 1
		fi
		echo "$label GREEN: airplane cold start reached interactive + walked the 4 UI routes (catalog/palate/log-new/settings) at zero connectivity — maestro rc=0 gated all $routes_walked asserts; routes_walked=$routes_walked (counted from the flow artifact — machine-produced, never console text); airplane_confirmed=yes (AC2 And / NFR-3); green-run CAPTURE (rc + full output — RETAINED for the close packet): $cap; flow: $tmp; airplane mode restored off"
		airplane_off
		return 0
	fi
	if [ "$rc" -eq 124 ]; then
		echo "$label RED: the maestro run hit the named $MAESTRO_TIMEOUT s budget (a wedged device/flow — named, never a silent hang); capture RETAINED: $cap" >&2
		printf '%s\n' "$(cat "$cap")" | tail -8 >&2
		airplane_off
		return 1
	fi
	echo "$label RED: the airplane walk flow FAILED — maestro exit $rc; AC2 And (NFR-3) not proven. P4 NAMED DIAGNOSIS (EC-3): if the failing asserts are the Catalog/Palate labels (the flow's first asserts), the device sat on the /log/new landing — a first-ever (fresh install) or draft-resume device BY the pinned launch table: a P4/marker-state event (provision with one completed cold start, re-run), NOT a zero-connectivity defect. capture RETAINED: $cap" >&2
	printf '%s\n' "$(cat "$cap")" | tail -8 >&2
	airplane_off
	return 1
}

# --- Arm C3 (P2 optional, TD-8): cold-start on the scheme-URI doorway. ----------
c3_deep_link() {
	local label="C3-deeplink"
	need_tool "$MAESTRO" "$label" || return 1
	scheme_resolves "$label" || return 1
	install_and_boot "$label" || return 1
	local fixt_id="FIXT-ENTRY-0001" # FIXT-class fictional id (self-evidently fictional; 2.3 §B discipline)
	# TRUE cold start ON THE URI (the arm's named shape). A warm deep-link start
	# of a still-booting app swallows the link: the VIEW intent reaches the
	# top-most activity after getInitialURL resolved (launcher intent) but before
	# expo-router's url listener attaches — the event is lost and the app parks
	# on the catalog (verified natively; a warm INTERACTIVE app navigates in ~4s).
	if ! adb_owned "$label" shell "am force-stop $PKG" >/dev/null 2>&1; then
		echo "$label RED: force-stop before the scheme-URI cold start failed (named) — a warm deep link would not prove the doorway cold open" >&2
		return 1
	fi
	sleep 1
	if ! adb_owned "$label" shell "am start -a android.intent.action.VIEW -d '$SCHEME://entry/$fixt_id'" >/dev/null 2>&1; then
		echo "$label RED: the $SCHEME:// deep link did not launch natively (named flake; deferral to 4.5 — R-012, never a silent skip)" >&2
		return 1
	fi
	# Bounded settle poll (the C1/C2 arms get their waits from Maestro; this adb-
	# probe arm has none — a cold deep-link boot paints the RN tree seconds after
	# `am start` returns, and a single-shot dump raced it into a bare-window red).
	# The poll can only DEFER a verdict, never invent one: a body that never
	# matches inside the budget is still the same RED with the same tree tail.
	local out="" waited=0 budget=30
	while [ "$waited" -lt "$budget" ]; do
		sleep 2; waited=$((waited + 2))
		if out="$(fresh_ui_dump "$label")" && printf '%s' "$out" | grep -iE "cannot be found|not found|can.t be found|can.t find|placeholder" >/dev/null; then
			echo "$label GREEN: cold-start on $SCHEME://entry/$fixt_id rendered the doorway not-found placeholder natively after ${waited}s settle (P2; the single-doorway re-read seam resolves to the string-keyed body)"
			return 0
		fi
	done
	echo "$label RED: the $SCHEME://entry/ cold start did not reach the not-found placeholder within a ${budget}s settle budget (got tree tail):" >&2
	printf '%s\n' "$out" | tail -6 >&2
	return 1
}

# --- Main: preconditions FIRST (fail closed + NAMED), then the burn-in loop. ----
TOTAL_ATTEMPTED=0; TOTAL_FAILED=0; GREEN_ITERATIONS=0; iter=1
SELECTED_ARMS=(c1_shell_flow c2_airplane_walk c3_deep_link)
RUN_MODE="full"
if [ "$SMOKE_ONLY" -eq 1 ]; then
	SELECTED_ARMS=(c1_shell_flow)
	RUN_MODE="smoke-only"
fi
echo "L3 shell cold-start arms: selected-arms=${#SELECTED_ARMS[@]} mode=$RUN_MODE"
if [ "$SMOKE_ONLY" -eq 1 ] && [ "$PKG" != "com.forgetfuldrinker" ]; then
	echo "PRECONDITION-MISSING: local smoke package must be com.forgetfuldrinker; refusing device mutation" >&2
	exit 1
fi
# Placement is resolved dynamically (serials move with AVD start order, founder-ruled
# 2026-09-21) after the knob gates; ownership stays by AVD name and is re-proven
# before every mutation.
SERIAL="$(resolve_owned_serial "$EXPECTED_AVD" "$SOCKET" "$LOCAL_ADB_PROBE")" || {
	echo "PRECONDITION-MISSING: assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET" >&2
	exit 1
}
export ADB_SERVER_SOCKET="$SOCKET"
export ANDROID_SERIAL="$SERIAL"
# Up-front precondition gate: a missing P1/P2 is the devcontainer red — fail fast,
# printing each named precondition exactly once (no arm body ever runs vacuously).
if ! preconditions_ok; then
	echo "L3 shell cold-start arms: RED — preconditions unsatisfied (devcontainer: no host adb listener / no dev build artifact); the named PRECONDITION-MISSING lines above are the honest step-4 red. Run on the host emulator (adb bridge + dev build) for green evidence. Never skip-green."
	exit 1
fi
# Self-cleaning (BMAD test-quality DoD): the arms drive the real app on the owned
# AVD, leaving entries/drafts/pinned Metro prefs behind. Register the restore
# before the first mutation so every exit path — green, red, or interrupted —
# returns the device to its documented empty-app baseline.
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$EXPECTED_AVD" "$PKG" "L3 shell cold-start arms"
while [ "$iter" -le "$BURN_IN" ]; do
	ARMS_ATTEMPTED=0; ARMS_FAILED=0
	for arm in "${SELECTED_ARMS[@]}"; do
		ARMS_ATTEMPTED=$((ARMS_ATTEMPTED + 1))
		if ! preconditions_ok; then # per-arm re-check: a dropped device mid-burn-in reds this arm, not a vacuous pass
			ARMS_FAILED=$((ARMS_FAILED + 1)); continue
		fi
		if ! "$arm"; then ARMS_FAILED=$((ARMS_FAILED + 1)); fi
	done
	TOTAL_ATTEMPTED=$((TOTAL_ATTEMPTED + ARMS_ATTEMPTED)); TOTAL_FAILED=$((TOTAL_FAILED + ARMS_FAILED))
	[ "$BURN_IN" -gt 1 ] && echo "L3 shell cold-start arms: burn-in iteration $iter/$BURN_IN: attempted=$ARMS_ATTEMPTED failed=$ARMS_FAILED"
	[ "$ARMS_FAILED" -eq 0 ] && GREEN_ITERATIONS=$((GREEN_ITERATIONS + 1))
	echo "L3 shell cold-start arms: attempted=$ARMS_ATTEMPTED failed=$ARMS_FAILED"
	iter=$((iter + 1))
done
echo "L3 shell cold-start arms: burn-in summary: iterations=$BURN_IN green=$GREEN_ITERATIONS arms-attempted=$TOTAL_ATTEMPTED arms-failed=$TOTAL_FAILED"
# Restore before reporting (the registered trap would also catch it; running it
# explicitly keeps the terminal report honest about the device state it leaves).
run_registered_owned_device_cleanup
if [ "$TOTAL_FAILED" -eq 0 ]; then
	echo "L3 shell cold-start arms: GREEN (host-emulator evidence; every runnable arm green in every burn-in iteration)"
	exit 0
fi
echo "L3 shell cold-start arms: RED — $TOTAL_FAILED arm(s) failed across $BURN_IN iteration(s); green evidence requires a host emulator run (E2E-economics DR)"
exit 1
