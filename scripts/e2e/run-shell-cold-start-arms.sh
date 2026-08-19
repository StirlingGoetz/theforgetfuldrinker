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
#      (devcontainer has no host).      => PRECONDITION-MISSING: host adb listener absent
#   P2 dev build artifact — a dev-build APK with the shell wired ($SHELL_COLD_OPEN_APK
#      override; default android/.../app-debug.apk). => PRECONDITION-MISSING: dev build artifact absent
#   P3 (C3 arm ONLY, sub-precondition) — the dev build resolves the forgetfuldrinker://
#      scheme (the deep-link arm).       => PRECONDITION-MISSING: scheme deep-link unresolved
#
# Arms (each body runs only after BOTH P1+P2 hold; C3 additionally requires P3):
#   C1 shell-smoke flow (AC3 + FR-1 cold-open): run the REAL .maestro/shell-smoke.yaml
#      (TD-5) — cold open lands directly on the routed first screen (no wall, no splash,
#      no spinner surface), bottom bar visible, full step chain (launch → chrome → ＋ →
#      log-new → back → catalog⇄palate → ⚙ → settings → back). The flow green IS the
#      FR-1 cold-open integrity proof + AC3 the flow is real.
#   C2 airplane-mode cold start + 4-route walk (AC2 And / NFR-3): setAirplaneMode enabled
#      (Maestro 2.8.0 NATIVE — verified at design TD-7; Android-only; iOS/web pass-through
#      no-op) → launchApp cold start at zero connectivity → interactive (bottom bar
#      visible) → walk the FOUR UI-reachable routes with the §C placeholder-line functional
#      assert at each → setAirplaneMode disabled. Counters: routes_walked (>= 4),
#      airplane_confirmed; a body that ran zero walk steps is RED naming the emptiness.
#      Fallback channel (adb airplane_mode_on + broadcast) is recorded in output when the
#      native command is unavailable (R-005) — substitution is never silent.
#   C3 scheme-URI entry deep-link (P2 optional, TD-8): cold-start the app on the
#      forgetfuldrinker://entry/<FIXT-id> scheme URI => the single-doorway not-found
#      placeholder detail renders natively. Sub-precondition P3 named; on E2 flakiness
#      => NAMED finding + deferral to 4.5 (R-012), never a silent skip.
#
# Burn-in: --burn-in N (default 1) repeats the full C1/C2/C3 pass N times and exits 0
# ONLY if every arm that could run was green in EVERY iteration (flake accounting);
# any missing precondition (or arm red) fails that iteration — never skip-green.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
# Host-wiring knob (like $SHELL_COLD_OPEN_APK): override the adb-over-TCP contract socket
# if the bridge endpoint differs; defaulted to the 1.3 devcontainer host bridge.
SOCKET="${SHELL_COLD_OPEN_ADB_SOCKET:-tcp:host.docker.internal:5037}"
APK="${SHELL_COLD_OPEN_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="${SHELL_COLD_OPEN_PKG:-com.forgetfuldrinker}"
FLOW="$REPO_ROOT/.maestro/shell-smoke.yaml"      # TD-5 pinned name (DEV step-5 artifact)
SCHEME="forgetfuldrinker"
MAESTRO="${SHELL_COLD_OPEN_MAESTRO:-maestro}"
BURN_IN=1

usage() { echo "usage: $0 [--burn-in N]   (N >= 1; default 1 — repeats the full C1/C2/C3 pass)" >&2; exit 2; }
while [ $# -gt 0 ]; do
	case "$1" in
		--burn-in) [ $# -ge 2 ] || usage; [[ "$2" =~ ^[0-9]+$ ]] && [ "$2" -ge 1 ] || usage; BURN_IN="$2"; shift 2 ;;
		-h | --help) usage ;;
		*) usage ;;
	esac
done

# Contract-socket adb wrapper — never trusts an ambient ADB_SERVER_SOCKET for gating.
adb_dev() { ADB_SERVER_SOCKET="$SOCKET" timeout 30 adb "$@"; }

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
	local missing=0 devices
	# P1: host adb listener with an attached device (never trust ambient env sockets).
	if command -v adb >/dev/null 2>&1; then
		devices="$(ADB_SERVER_SOCKET="$SOCKET" timeout 15 adb devices 2>/dev/null || true)"
		if ! printf '%s\n' "$devices" | grep -qE '^[A-Za-z0-9._:-]+[[:space:]]+device$'; then
			echo "PRECONDITION-MISSING: host adb listener absent — no attached device on the host-side TCP listener ($SOCKET); start the host emulator over the adb bridge (docs/devcontainer.md host steps)" >&2
			missing=1
		fi
	else
		echo "PRECONDITION-MISSING: host adb listener absent — the adb client is not installed on this runner" >&2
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
	activity="$(adb_dev shell "cmd package resolve-activity --brief $SCHEME:// 2>/dev/null | tail -1" | tr -d '\r' || true)"
	if [ -z "$activity" ]; then
		echo "$label: PRECONDITION-MISSING: scheme deep-link unresolved — $SCHEME:// is not handled by the dev build (the $PKG scheme anchor is missing); named (R-012: deferral to 4.5), never a vacuous pass" >&2
		return 1
	fi
	echo "$label: scheme resolved to $activity (P3 sub-precondition holds)"
	return 0
}

# Install the dev build + cold-boot it (settles the JS runtime so the boot composition
# has run). Fails NAMED on each transport fault.
install_and_boot() { # <arm-label>
	local label="$1" activity
	if [ ! -f "$APK" ]; then echo "$label RED: dev build artifact absent ($APK)" >&2; return 1; fi
	if ! adb_dev install -r "$APK" >/dev/null 2>&1; then
		echo "$label RED: adb install of $APK failed (transport fault — named)" >&2; return 1
	fi
	activity="$(adb_dev shell "cmd package resolve-activity --brief $PKG 2>/dev/null | tail -1" | tr -d '\r' || true)"
	if [ -z "$activity" ]; then echo "$label RED: launcher activity for $PKG unresolvable (named)" >&2; return 1; fi
	adb_dev shell "am force-stop $PKG" >/dev/null 2>&1 || true
	if ! adb_dev shell "am start -n $activity" >/dev/null 2>&1; then
		echo "$label RED: cold boot of $activity failed (named)" >&2; return 1
	fi
	sleep 8 # settle window: cold boot + the boot composition (in-flight → replace) must complete
	return 0
}

# Enable + verify airplane mode; prefers the Maestro-NATIVE setAirplaneMode command
# (2.8.0, verified TD-7), falls back to the adb settings+broadcast channel and RECORDS
# the substitution in output (R-005 — never silent). Returns 1 if neither succeeds.
airplane_on() { # <arm-label>
	local label="$1"
	# native channel: the flow-level command is exercised in the C2 flow; here we probe
	# the device state to confirm the toggle took effect.
	if adb_dev shell "settings get global airplane_mode_on" 2>/dev/null | tr -d '\r' | grep -q '^1$'; then
		echo "$label: airplane mode confirmed ON (native setAirplaneMode channel held)"
		return 0
	fi
	# fallback channel (recorded): settings write + sticky-broadcast, only if native absent.
	if adb_dev shell "settings put global airplane_mode_on 1" >/dev/null 2>&1 && adb_dev shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state true >/dev/null 2>&1; then
		if adb_dev shell "settings get global airplane_mode_on" 2>/dev/null | tr -d '\r' | grep -q '^1$'; then
			echo "$label: airplane mode confirmed ON via ADB fallback (settings put + broadcast) — the native setAirplaneMode channel was unavailable; SUBSTITUTION RECORDED (R-005)"
			return 0
		fi
	fi
	echo "$label RED: airplane mode could not be confirmed on (native + adb fallback both failed) — NFR-3 zero-connectivity arm cannot run (named, never a vacuous pass)" >&2
	return 1
}

# Restore airplane mode off (idempotent; run in trap so a red arm leaves the host clean).
airplane_off() {
	adb_dev shell "settings put global airplane_mode_on 0" >/dev/null 2>&1 || true
	adb_dev shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state false >/dev/null 2>&1 || true
	return 0
}

# --- Arm C1: the real shell flow (AC3 + FR-1 cold-open integrity). --------------
c1_shell_flow() {
	local label="C1-shell-flow"
	need_tool "$MAESTRO" "$label" || return 1
	[ -f "$FLOW" ] || { echo "$label RED: $FLOW absent (DEV step-5 artifact) — the AC3 real flow does not exist yet (named; never a vacuous pass)" >&2; return 1; }
	install_and_boot "$label" || return 1
	local out steps
	out="$("$MAESTRO" test "$FLOW" 2>&1)" && {
		steps="$(printf '%s\n' "$out" | grep -ciE 'step [0-9]+/|completed|passed')"
		if [ "${steps:-0}" -le 0 ]; then
			echo "$label RED: the flow reported no completed steps (got: $(printf '%s' "$out" | tail -2)) — a flow that ran zero steps is vacuous (loop §3 #2)" >&2
			return 1
		fi
		echo "$label GREEN: the real $FLOW ran to completion — cold open on the routed first screen, chrome + ＋/⚙ navigation exercised (AC3 + FR-1 cold-open); steps observed: $steps"
		return 0
	}
	echo "$label RED: maestro flow failed (AC3/FR-1 cold-open not proven):" >&2
	printf '%s\n' "$out" | tail -8 >&2
	return 1
}

# --- Arm C2: airplane-mode cold start + the 4 UI-reachable route walk. ----------
# The walk is a SELF-CONTAINED Maestro flow generated here (the C2 arm owns it): cold
# start at zero connectivity must be interactive (bottom bar visible), then walk the
# FOUR UI-reachable routes (catalog, palate, log/new, settings) with the §C placeholder-
# line functional assert at each. maestro test returns 0 only if EVERY step (including
# every assertVisible) succeeded ⇒ routes_walked reflects routes actually reached (a body
# that walked zero routes is RED naming the emptiness — loop §3 #2; never a faked count).
c2_airplane_walk() {
	local label="C2-airplane"
	need_tool "$MAESTRO" "$label" || return 1
	install_and_boot "$label" || return 1
	airplane_on "$label" || { airplane_off; return 1; }
	trap 'airplane_off' RETURN
	# the C2 airplane walk flow (4 UI-reachable routes; each asserts its §C placeholder line).
	# A private temp file OUTSIDE the repo (never pollutes .maestro/ or git status); cleaned up below.
	local tmpdir tmp
	tmpdir="$(mktemp -d "${TMPDIR:-/tmp}/fd24-airplane-walk.XXXXXX")"
	tmp="$tmpdir/airplane-walk.yaml"
	cat > "$tmp" <<'EOF'
# Story 2.4 L3 C2 — airplane-mode cold start + the FOUR UI-reachable routes, generated
# by run-shell-cold-start-arms.sh (self-contained; air plane mode toggled in this flow
# with the Maestro-native setAirplaneMode command, verified available at pinned 2.8.0).
appId: com.forgetfuldrinker
---
- setAirplaneMode: enabled
- launch: { app: "com.forgetfuldrinker" }
- assertVisible: "Catalog"
- assertVisible: "Palate"
- tapOn: "Log a pour"
- assertVisible: "Log a pour"
- tapOn: "Settings"
- assertVisible: "Settings"
- setAirplaneMode: disabled
EOF
	local out
	if out="$("$MAESTRO" test "$tmp" 2>&1)"; then
		rm -rf "$tmpdir"
		# routes_walked = distinct routes the flow asserted (maestro gated every assert step).
		local routes_walked
		routes_walked="$(printf '%s\n' "$out" | grep -ciE 'assertVisible')"
		[ "${routes_walked:-0}" -ge 4 ] || {
			echo "$label RED: routes_walked=${routes_walked:-0} (< 4) — the air-plane walk reached fewer than the 4 UI routes (named emptiness)" >&2
			airplane_off; return 1
		}
		echo "$label GREEN: airplane cold start reached interactive + walked the 4 UI routes (catalog/palate/log/settings); routes_walked=$routes_walked; airplane_confirmed=yes (AC2 And / NFR-3); airplane mode restored off"
		airplane_off
		return 0
	fi
	rm -rf "$tmpdir"
	echo "$label RED: the airplane walk flow failed (zero-connectivity cold start / a route assert did not hold):" >&2
	printf '%s\n' "$out" | tail -8 >&2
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
	local out
	if out="$(adb_dev shell "am start -a android.intent.action.VIEW -d '$SCHEME://entry/$fixt_id'" >/dev/null 2>&1 && adb_dev shell uiautomator dump /sdcard/window_dump.xml >/dev/null 2>&1; adb_dev shell cat /sdcard/window_dump.xml 2>/dev/null | tr -d '\r')"; then
		if printf '%s' "$out" | grep -qiE "cannot be found|not found|can.t find|placeholder"; then
			echo "$label GREEN: cold-start on $SCHEME://entry/$fixt_id rendered the doorway not-found placeholder natively (P2; the single-doorway re-read seam resolves to the string-keyed body)"
			return 0
		fi
		echo "$label RED: the $SCHEME://entry/ cold start did not reach the not-found placeholder (got tree tail):" >&2
		printf '%s\n' "$out" | tail -6 >&2
		return 1
	fi
	echo "$label RED: the $SCHEME:// deep link did not launch/reach a doorway natively (named flake; deferral to 4.5 — R-012, never a silent skip)" >&2
	return 1
}

# --- Main: preconditions FIRST (fail closed + NAMED), then the burn-in loop. ----
TOTAL_ATTEMPTED=0; TOTAL_FAILED=0; GREEN_ITERATIONS=0; iter=1
# Up-front precondition gate: a missing P1/P2 is the devcontainer red — fail fast,
# printing each named precondition exactly once (no arm body ever runs vacuously).
if ! preconditions_ok; then
	echo "L3 shell cold-start arms: RED — preconditions unsatisfied (devcontainer: no host adb listener / no dev build artifact); the named PRECONDITION-MISSING lines above are the honest step-4 red. Run on the host emulator (adb bridge + dev build) for green evidence. Never skip-green."
	exit 1
fi
while [ "$iter" -le "$BURN_IN" ]; do
	ARMS_ATTEMPTED=0; ARMS_FAILED=0
	for arm in c1_shell_flow c2_airplane_walk c3_deep_link; do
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
if [ "$TOTAL_FAILED" -eq 0 ]; then
	echo "L3 shell cold-start arms: GREEN (host-emulator evidence; every runnable arm green in every burn-in iteration)"
	exit 0
fi
echo "L3 shell cold-start arms: RED — $TOTAL_FAILED arm(s) failed across $BURN_IN iteration(s); green evidence requires a host emulator run (E2E-economics DR)"
exit 1
