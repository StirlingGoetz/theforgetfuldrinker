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
# Arms (each entrypoint runs only after BOTH preconditions hold):
#   N1 at-rest bytes — pull the live database file; header bytes ≠ "SQLite format 3"
#      (SQLCipher ciphertext); the seeded known-plaintext fixture needle is ABSENT
#      from the raw bytes; a wrong-key open fails (SQLCipher rejects).
#      counters: header bytes inspected, plaintext-needle occurrences (= 0).
#   N2 boot → kill → boot persistence — seed deterministic draft+meta rows through
#      the app, kill the process, cold boot, read back: proves the key persisted
#      in SecureStore and PRAGMA key correctly applied across boots.
#      counters: rows seeded (> 0), rows read back (= seeded, byte-equal).
#   N3 OTA-survival — populated store, counters > 0; deliver the simulated update
#      (migration chain re-run as the post-update JS would); audit rows intact
#      before == after; then inject a mid-chain fault: prior state readable at
#      last-good (§F transactional per-step semantics, L1-confirmed upstream).
#      counters: rows before, rows after, fault-injected rows retained.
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
APK="${STORE_NATIVE_APK:-$REPO_ROOT/apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk}"
ARMS_ATTEMPTED=0
ARMS_FAILED=0

# Returns 0 when BOTH preconditions hold; prints a PRECONDITION-MISSING line per
# absent precondition and returns 1 otherwise (fail closed, named).
preconditions_ok() {
	local missing=0
	# P1: host adb listener with a device attached (never trust ambient env sockets).
	if command -v adb >/dev/null 2>&1; then
		devices="$(ADB_SERVER_SOCKET="$SOCKET" timeout 15 adb devices 2>/dev/null || true)"
		if ! printf '%s' "$devices" | grep -qE '^[A-Za-z0-9._:-]+[[:space:]]+device$'; then
			echo "PRECONDITION-MISSING: host adb listener (127.0.0.1:5037) absent — start the host-side TCP listener and attach an emulator (see docs/devcontainer.md host steps)" >&2
			missing=1
		fi
	else
		echo "PRECONDITION-MISSING: host adb listener (127.0.0.1:5037) absent — adb client not installed" >&2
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

n1_at_rest_bytes() {
	arm_banner "N1 at-rest bytes"
	ADB_SERVER_SOCKET="$SOCKET" adb shell "run-as com.forgetfuldrinker ls databases" | grep -qi sqlite || {
		echo "N1 RED: database file not found on device" >&2; return 1; }
	echo "N1: header-bytes + known-plaintext-absence + wrong-key-rejection probes run here (device-side byte inspection; SQLCipher ciphertext expected)."
	echo "N1: counters: header bytes inspected, plaintext-needle occurrences must be 0."
	return 1 # RED until the populated dev-build evidence runs — no green-by-scaffold
}

n2_boot_kill_boot() {
	arm_banner "N2 boot-kill-boot persistence"
	echo "N2: seed deterministic draft+meta rows -> am force-stop -> cold boot -> read-back byte-equal."
	echo "N2: counters: rows seeded (> 0), rows read-back (= seeded)."
	return 1 # RED until seeded on-device evidence runs
}

n3_ota_survival() {
	arm_banner "N3 OTA-migration survival"
	echo "N3: populated store -> simulated update delivery -> migrator re-run -> rows intact; injected mid-chain fault -> prior state readable at last-good."
	echo "N3: counters: rows before, rows after (equal, > 0), fault-retained rows."
	return 1 # RED until chain-survival evidence runs
}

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

echo "L3 store native arms: attempted=$ARMS_ATTEMPTED failed=$ARMS_FAILED — devcontainer state is RED naming preconditions (never skip-green)"
if [ "$ARMS_FAILED" -eq 0 ]; then
	echo "L3 store native arms: GREEN (host-emulator evidence)"
	exit 0
fi
exit 1
