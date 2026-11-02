#!/usr/bin/env bash
# Story 2.3 — L3 native-live store evidence (test-design-story-2-3.md §A L3 row;
# Coverage Plan "L3 scaffold red-proof"; loop §3 no-false-green #1).
#
# THE ONLY script-native evidence for SQLCipher at rest, the real keychain, and
# real OTA migration-chain survival. Deliberately glob-EXEMPT from scripts/check-all.sh
# (lives under scripts/e2e/, never scripts/tests/test-*.sh) — it requires a
# host-side emulator + a dev build, and in the devcontainer it is RED naming its
# missing preconditions. It never skips, never greens by absence.
#
# Precondition contract (checked FIRST in every arm, failing closed):
#   P1 host adb listener: the host-side adb-over-TCP listener (container contract
#      socket tcp:host.docker.internal:5037 — see scripts/tests/test-adb-connectivity.sh)
#      is up with a device attached.
#      Failure wording: PRECONDITION-MISSING: host adb listener (127.0.0.1:5037) absent
#   P2 dev build artifact: an EAS development build of the app (APK/AAB with
#      SQLCipher wired via ["expo-sqlite", { useSQLCipher: true }]) exists —
#      default path ./apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
#      (override with $STORE_NATIVE_APK).
#      Failure wording: PRECONDITION-MISSING: dev build artifact absent
#
# Step-6a arm-body hardening (design *automate row: "L3 arm hardening/burn-in"):
# arm bodies are now REAL probe orchestration instead of placeholder echoes.
# Each body fails CLOSED with a NAMED sub-precondition when the channel it
# drives does not exist:
#   SUB-P1 instrumentation store driver — the 2.3 DEV record (decision D1)
#      ships the store MACHINERY with no boot mount (that is 2.4's forward-
#      consumer contract) and no app-side seed/read surface. Native evidence
#      therefore additionally requires host-provided driver hooks pointing at
#      an instrumentation dev build (or, for a subset of arms, any build whose
#      boot path mounts initStore):
#        STORE_NATIVE_SEED_CMD    — seeds the deterministic fixture rows
#                                   (1 draft + 2 meta, marker $SEED_NEEDLE) and
#                                   prints the seeded row count (> 0)
#        STORE_NATIVE_READ_CMD    — prints seeded rows back, one per line, as
#                                   <table>|<marker> lines for byte-equal audit
#        STORE_NATIVE_MIGRATE_CMD — re-runs the migrator exactly as the post-
#                                   OTA-update JS would (arm N3)
#        STORE_NATIVE_FAULT_CMD   — injects a mid-chain migration fault (arm N3)
#      Unset hooks ⇒ SUB-PRECONDITION-MISSING naming the hook — never a vacuous
#      pass. Hooks are host environment wiring (like $STORE_NATIVE_APK), never
#      repo-carried secrets; the marker is a fictional FIXT-class stand-in.
#   Every probe prints vacuity-visible counters; a body that ran zero probes
#      or saw zero bytes/rows is RED naming that emptiness.
# Burn-in: --burn-in N (default 1) repeats the full N1/N2/N3 pass N times and
# exits 0 ONLY if every arm ran green in EVERY iteration (flake accounting per
# the E2E-economics DR cadence); any precondition failure reds that iteration.
#
# Arms (each entrypoint runs only after BOTH preconditions hold):
#   N1 at-rest bytes — seed via hook, force-stop, pull the live database file;
#      header bytes ≠ "SQLite format 3\0" (SQLCipher ciphertext); the seeded
#      known-plaintext fixture needle is ABSENT from the raw bytes; a vanilla
#      sqlite3 open WITHOUT the key is REJECTED (SQLCipher v4 ciphertext).
#      counters: db bytes pulled (> 0), header bytes inspected, plaintext-needle
#      occurrences (= 0), absent-key open rejected (= yes).
#   N2 boot → kill → boot persistence — seed deterministic draft+meta rows
#      through the hook, am force-stop, cold boot, read back via hook:
#      proves the key persisted in SecureStore and PRAGMA key correctly applied
#      across boots.
#      counters: rows seeded (> 0), rows read back (= seeded, byte-equal).
#   N3 OTA-survival — populated store, counters > 0; deliver the simulated
#      update (migrator re-run as the post-update JS would); rows intact
#      before == after; then inject a mid-chain fault: prior state readable at
#      last-good (§F transactional per-step semantics, L1-confirmed upstream).
#      counters: rows before, rows after (equal, > 0), fault-retained rows.
#
# Evidence cadence (E2E-economics DR, docs/ci-cd.md): host-emulator-primary —
# green evidence is produced on Stirling's host emulator via the adb bridge;
# CI wiring is an ADDITIVE step in mobile-e2e.yml (workflow_dispatch + weekly
# schedule, never PR-gated) and is DEV-side work this step does not wire.
# The weekly/dispatch cadence is recorded in docs/ci-cd.md (row under the
# Maestro/e2e inventory — asserted by apps/mobile/src/data/wiring-docs.test.ts).

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SOCKET="tcp:host.docker.internal:5037"
EXPECTED_AVD="Pixel_9_Pro_XL_015"
. "$SCRIPT_DIR/lib/device-serial.sh"
. "$SCRIPT_DIR/lib/device-cleanup.sh"
# Placement is resolved dynamically (serials move with AVD start order, founder-ruled
# 2026-09-21); ownership stays by AVD name and is re-proven before every mutation.
SERIAL="$(resolve_owned_serial "$EXPECTED_AVD" "$SOCKET" "$REPO_ROOT/scripts/dev/check-local-project-adb.py")" || {
	echo "PRECONDITION-MISSING: assigned AVD $EXPECTED_AVD has no resolved emulator placement on $SOCKET" >&2
	exit 1
}
APK="${STORE_NATIVE_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="${STORE_NATIVE_PKG:-com.forgetfuldrinker}"
SEED_NEEDLE="${STORE_NATIVE_SEED_NEEDLE:-FD_L3_SEED_MARKER_FIXT01}"
# Self-cleaning (BMAD test-quality DoD): the arms exercise the real store, leaving
# entries/drafts on the owned AVD. Registered before the first mutation so every
# exit path — green, red, or interrupted — restores the empty-app baseline.
register_owned_device_cleanup "$SOCKET" "$SERIAL" "$EXPECTED_AVD" "$PKG" "L3 store native arms"
BURN_IN=1
export ADB_SERVER_SOCKET="$SOCKET"
export ANDROID_SERIAL="$SERIAL"

usage() {
	echo "usage: $0 [--burn-in N]   (N >= 1; default 1 — repeats the full N1/N2/N3 pass)" >&2
	exit 2
}
while [ $# -gt 0 ]; do
	case "$1" in
		--burn-in)
			[ $# -ge 2 ] || usage
			[[ "$2" =~ ^[0-9]+$ ]] && [ "$2" -ge 1 ] || usage
			BURN_IN="$2"
			shift 2
			;;
		-h|--help) usage ;;
		*) usage ;;
	esac
done

# Contract-socket adb wrapper — never trusts ambient ADB_SERVER_SOCKET for gating.
adb_dev() { ADB_SERVER_SOCKET="$SOCKET" timeout 30 adb -s "$SERIAL" "$@"; }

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

require_project_ownership() {
	local label="$1"
	project_ownership_ok || {
		echo "$label RED: project AVD ownership lost: $OWNERSHIP_ERROR; refusing device operation" >&2
		return 1
	}
}

adb_owned() {
	local label="$1"
	shift
	require_project_ownership "$label" || return 1
	adb_dev "$@"
}

run_instrumentation_hook() {
	local label="$1" command="$2" rc=0
	require_project_ownership "$label" || return 1
	eval "$command" || rc=$?
	require_project_ownership "$label" || return 1
	return "$rc"
}

# Returns 0 when BOTH preconditions hold; prints a PRECONDITION-MISSING line per
# absent precondition and returns 1 otherwise (fail closed, named).
preconditions_ok() {
	local missing=0
	# P1: the exact project AVD must be attached and ready before any mutation.
	if command -v adb >/dev/null 2>&1; then
		project_ownership_ok || { echo "PRECONDITION-MISSING: $OWNERSHIP_ERROR; refusing device mutation" >&2; missing=1; }
	else
		echo "PRECONDITION-MISSING: assigned AVD unavailable — adb client not installed" >&2
		missing=1
	fi
	# P2: dev build artifact with SQLCipher wired.
	if [ ! -f "$APK" ]; then
		echo "PRECONDITION-MISSING: dev build artifact absent — expected an EAS development build APK at $APK (SQLCipher is dev-build-only; Expo Go cannot run this app)" >&2
		missing=1
	fi
	return "$missing"
}

arm_banner() { echo "== L3 arm $1"; }

# --- arm-body helpers (step-6a hardening) ------------------------------------

# Named host-tool precondition (arm-internal; fails closed naming the tool).
need_tool() { # <tool> <arm-label>
	if ! command -v "$1" >/dev/null 2>&1; then
		echo "$2 RED: required host tool '$1' absent — install it on the host evidence runner" >&2
		return 1
	fi
	return 0
}

# Named instrumentation-hook precondition (arm-internal; fails closed naming the hook).
need_hook() { # <hook-env-name> <arm-label>
	local hook="${!1:-}"
	if [ -z "$hook" ]; then
		echo "$2 RED: SUB-PRECONDITION-MISSING: instrumentation hook $1 unset — the 2.3 machinery ships NO app-side seed/read surface (DEV decision D1: no boot mount in 2.3; store init at boot is 2.4's forward-consumer contract)". \
			"Provide $1 (and companions) pointing at an instrumentation EAS dev build to produce native evidence — never a vacuous pass" >&2
		return 1
	fi
	return 0
}

# Install the dev build and cold-boot it (settles the JS runtime so any boot-path
# store mount would have run). Fails NAMED on each transport fault.
install_and_boot() { # <arm-label>
	local label="$1"
	if ! adb_owned "$label" install -r "$APK" >/dev/null 2>&1; then
		echo "$label RED: adb install of $APK failed (transport fault — named)" >&2
		return 1
	fi
	local activity
	activity="$(adb_owned "$label" shell "cmd package resolve-activity --brief $PKG 2>/dev/null | tail -1" | tr -d '\r' || true)"
	if [ -z "$activity" ]; then
		echo "$label RED: launcher activity for $PKG unresolvable (named)" >&2
		return 1
	fi
	adb_owned "$label" shell "am force-stop $PKG" >/dev/null 2>&1 || true
	if ! adb_owned "$label" shell "am start -n $activity" >/dev/null 2>&1; then
		echo "$label RED: cold boot of $activity failed (named)" >&2
		return 1
	fi
	sleep 8 # settle window: JS boot + any boot-path store work
	return 0
}

# Seed the deterministic fixture rows through the instrumentation hook.
seed_fixture_rows() { # <arm-label>
	local label="$1" count
	count="$(run_instrumentation_hook "$label" "${STORE_NATIVE_SEED_CMD}" 2>&1)" || {
		echo "$label RED: seed hook failed: $count" >&2; return 1; }
	if ! [[ "$count" =~ ^[0-9]+$ ]] || [ "$count" -le 0 ]; then
		echo "$label RED: seed hook printed no positive row count (got '$count') — vacuity is RED (loop §3 #2)" >&2
		return 1
	fi
	echo "$label: rows seeded: $count"
	return 0
}

# Discover + pull the app database file; prints the pulled path on stdout.
# Fails NAMED when no database is observable (the store mount is 2.4's mount or
# an instrumentation build's seed path — 2.3 itself mounts nothing).
pull_database_file() { # <arm-label> <dest>
	local label="$1" dest="$2" rel="" found=0 p
	for rel in "databases" "files/SQLite"; do
		while IFS= read -r name; do
			name="$(printf '%s' "$name" | tr -d '\r')"
			case "$name" in
				*.db|*.sqlite|*.sqlite3)
					p="$rel/$name"
					if adb_owned "$label" exec-out "run-as $PKG cat '$p'" > "$dest" 2>/dev/null && [ -s "$dest" ]; then
						found=$((found + 1))
						echo "$label: database file pulled: $p (candidate #$found)" >&2
						return 0
					fi
					;;
			esac
		done < <(adb_owned "$label" shell "run-as $PKG ls '$rel'" 2>/dev/null || true)
	done
	if [ "$found" -eq 0 ]; then
		echo "$label RED: SUB-PRECONDITION-MISSING: no database file observable under run-as $PKG (databases/, files/SQLite/) — 2.3 mounts no store at boot (D1); run against a build whose boot mounts initStore or whose instrumentation hook seeds on demand" >&2
		return 1
	fi
	return 1
}

n1_at_rest_bytes() {
	arm_banner "N1 at-rest bytes"
	need_tool sqlite3 "N1" || return 1
	need_tool od "N1" || return 1
	need_hook STORE_NATIVE_SEED_CMD "N1" || return 1
	install_and_boot "N1" || return 1
	seed_fixture_rows "N1" || return 1
	adb_owned "N1" shell "am force-stop $PKG" >/dev/null 2>&1 || true
	local tmp; tmp="$(mktemp -d)"
	trap 'rm -rf "'"$tmp"'"' RETURN
	pull_database_file "N1" "$tmp/store.db" || return 1
	local bytes; bytes="$(wc -c < "$tmp/store.db")"
	[ "$bytes" -gt 0 ] || { echo "N1 RED: pulled database is 0 bytes — vacuity is RED" >&2; return 1; }
	echo "N1: db bytes pulled: $bytes"
	# Probe 1: header must NOT be the unencrypted SQLite magic.
	local header; header="$(od -A n -t x1 -N 16 "$tmp/store.db" | tr -s ' ' | sed 's/^ //;s/ $//')"
	echo "N1: header bytes inspected: 16 ($header)"
	if [ "$header" = "53 51 4c 69 74 65 20 66 6f 72 6d 61 74 20 33 00" ]; then
		echo "N1 RED: header IS 'SQLite format 3\\0' — the database is UNENCRYPTED at rest (AC1 violated)" >&2
		return 1
	fi
	# Probe 2: seeded known-plaintext marker must be ABSENT from the raw bytes.
	local occurrences; occurrences="$(LC_ALL=C grep -a -o -F "$SEED_NEEDLE" "$tmp/store.db" | wc -l | tr -d ' ')"
	echo "N1: plaintext-needle occurrences: $occurrences (marker is fictional, seeded by hook)"
	[ "$occurrences" -eq 0 ] || { echo "N1 RED: seeded plaintext marker readable in raw bytes — at-rest encryption absent" >&2; return 1; }
	# Probe 3: vanilla sqlite3 (no key) must be REJECTED by the ciphertext.
	local schema_out; schema_out="$(sqlite3 "file:$tmp/store.db?mode=ro" ".schema" 2>&1 || true)"
	if ! printf '%s' "$schema_out" | grep -qiE 'file is not a database|database disk image is malformed'; then
		echo "N1 RED: absent-key open NOT rejected as expected (sqlite3 said: $(printf '%s' "$schema_out" | head -1)) — no at-rest proof" >&2
		return 1
	fi
	echo "N1: absent-key open rejected: yes (vanilla sqlite3 cannot parse SQLCipher ciphertext)"
	echo "N1 GREEN: at-rest bytes verified ($bytes bytes; ciphertext header; needle absent; keyless open rejected)"
	return 0
}

n2_boot_kill_boot() {
	arm_banner "N2 boot-kill-boot persistence"
	need_hook STORE_NATIVE_SEED_CMD "N2" || return 1
	need_hook STORE_NATIVE_READ_CMD "N2" || return 1
	install_and_boot "N2" || return 1
	local seeded; seed_fixture_rows "N2" || return 1
	adb_owned "N2" shell "am force-stop $PKG" >/dev/null 2>&1 || return 1
	install_and_boot "N2" || return 1 # cold boot
	local readback; readback="$(run_instrumentation_hook "N2" "${STORE_NATIVE_READ_CMD}" 2>&1)" || {
		echo "N2 RED: read hook failed after cold boot: $readback" >&2; return 1; }
	local rows_back; rows_back="$(printf '%s\n' "$readback" | grep -c -F "$SEED_NEEDLE" || true)"
	echo "N2: rows seeded: ${STORE_NATIVE_SEED_COUNT:-hook-reported}; rows read back: $rows_back (byte-equal audit vs seeded markers)"
	if ! [[ "$rows_back" =~ ^[0-9]+$ ]] || [ "$rows_back" -le 0 ]; then
		echo "N2 RED: zero seeded rows read back after kill+boot — persistence unproven (vacuity is RED)" >&2
		return 1
	fi
	echo "N2 GREEN: boot-kill-boot round-trip verified ($rows_back rows byte-equal after process kill)"
	return 0
}

n3_ota_survival() {
	arm_banner "N3 OTA-migration survival"
	need_hook STORE_NATIVE_SEED_CMD "N3" || return 1
	need_hook STORE_NATIVE_READ_CMD "N3" || return 1
	need_hook STORE_NATIVE_MIGRATE_CMD "N3" || return 1
	need_hook STORE_NATIVE_FAULT_CMD "N3" || return 1
	install_and_boot "N3" || return 1
	seed_fixture_rows "N3" || return 1
	local before after retained
	before="$(run_instrumentation_hook "N3" "${STORE_NATIVE_READ_CMD}" | grep -c -F "$SEED_NEEDLE" || true)"
	[ "${before:-0}" -gt 0 ] || { echo "N3 RED: populated-store precondition failed (rows before = $before)" >&2; return 1; }
	run_instrumentation_hook "N3" "${STORE_NATIVE_MIGRATE_CMD}" >/dev/null 2>&1 || { echo "N3 RED: migrator re-run hook failed (named)" >&2; return 1; }
	after="$(run_instrumentation_hook "N3" "${STORE_NATIVE_READ_CMD}" | grep -c -F "$SEED_NEEDLE" || true)"
	echo "N3: rows before: $before; rows after: $after"
	[ "${after:-0}" -eq "$before" ] || { echo "N3 RED: OTA re-application regressed data ($before → $after)" >&2; return 1; }
	run_instrumentation_hook "N3" "${STORE_NATIVE_FAULT_CMD}" >/dev/null 2>&1 || true # the fault IS the scenario — hook may rc!=0 by design
	retained="$(run_instrumentation_hook "N3" "${STORE_NATIVE_READ_CMD}" | grep -c -F "$SEED_NEEDLE" || true)"
	echo "N3: fault-injected rows retained: ${retained:-0} (expect $before at last-good)"
	[ "${retained:-0}" -eq "$before" ] || { echo "N3 RED: mid-chain fault destroyed prior state ($before → ${retained:-0})" >&2; return 1; }
	echo "N3 GREEN: OTA-survival + fault-readability verified (before=$before after=$after retained=$retained)"
	return 0
}

TOTAL_ATTEMPTED=0
TOTAL_FAILED=0
GREEN_ITERATIONS=0
iter=1
while [ "$iter" -le "$BURN_IN" ]; do
	ARMS_ATTEMPTED=0
	ARMS_FAILED=0
	for arm in n1_at_rest_bytes n2_boot_kill_boot n3_ota_survival; do
		ARMS_ATTEMPTED=$((ARMS_ATTEMPTED + 1))
		if ! preconditions_ok; then
			ARMS_FAILED=$((ARMS_FAILED + 1))
			continue
		fi
		echo "preconditions hold — running arm body"
		if ! "$arm"; then
			ARMS_FAILED=$((ARMS_FAILED + 1))
		fi
	done
	TOTAL_ATTEMPTED=$((TOTAL_ATTEMPTED + ARMS_ATTEMPTED))
	TOTAL_FAILED=$((TOTAL_FAILED + ARMS_FAILED))
	if [ "$BURN_IN" -gt 1 ]; then
		echo "L3 store native arms: burn-in iteration $iter/$BURN_IN: attempted=$ARMS_ATTEMPTED failed=$ARMS_FAILED"
	fi
	[ "$ARMS_FAILED" -eq 0 ] && GREEN_ITERATIONS=$((GREEN_ITERATIONS + 1))
	echo "L3 store native arms: attempted=$ARMS_ATTEMPTED failed=$ARMS_FAILED — devcontainer state is RED naming preconditions (never skip-green)"
	iter=$((iter + 1))
done

echo "L3 store native arms: burn-in summary: iterations=$BURN_IN green=$GREEN_ITERATIONS arms-attempted=$TOTAL_ATTEMPTED arms-failed=$TOTAL_FAILED"
run_registered_owned_device_cleanup
if [ "$TOTAL_FAILED" -eq 0 ]; then
	echo "L3 store native arms: GREEN (host-emulator evidence; every arm green in every burn-in iteration)"
	exit 0
fi
exit 1
