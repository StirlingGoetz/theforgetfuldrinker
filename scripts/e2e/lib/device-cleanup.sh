# Shared device-state restoration for the e2e runners (BMAD test-quality
# "Self-Cleaning" Definition of Done; maestro-flows "flows must be
# self-contained").
#
# Runners establish a known pre-state before each trial (install + `pm clear` +
# the app-scoped Metro host pin + seeded corpus). That gives isolation BETWEEN
# trials, but on its own it leaves the LAST trial's data on the device when the
# runner exits. This lib is the missing half: every device-mutating runner
# registers a restore here, and the owned AVD returns to its documented
# empty-app baseline whether the arm passed, failed, or was interrupted.
#
# Ownership is re-proven immediately before the mutation, exactly like every
# other device write: a recycled serial (another project's AVD now holding the
# placement) refuses the clear rather than wiping someone else's data. The
# restore is scoped to the single app package; it never touches system state,
# other packages, or the shared ADB server lifecycle.
#
# Restoring is not optional. A run that cannot restore its device state is a
# NAMED red, never a skip-green: it leaves unknown data behind for the next run.

# cleanup_owned_device_state <socket> <serial> <expected-avd> <package> <label> [<adb-timeout-seconds>]
#
# Clears this app's data on the owned AVD and drops the run's reverse mapping.
# Idempotent, `set -e`-safe, silent on success. Returns 0 when the owned device
# provably holds no app data afterwards; non-zero with a named diagnostic
# otherwise.
cleanup_owned_device_state() {
	local socket="$1" serial="$2" expected_avd="$3" pkg="$4" label="$5"
	local budget="${6:-60}"
	local observed cleared

	if [ -z "$socket" ] || [ -z "$serial" ] || [ -z "$expected_avd" ] || [ -z "$pkg" ]; then
		echo "$label: CLEANUP RED — restore was called without a resolved socket/serial/AVD/package; device state is unknown" >&2
		return 1
	fi

	# Ownership re-proof: the placement must still be the project-owned AVD.
	observed="$(ADB_SERVER_SOCKET="$socket" timeout "$budget" adb -s "$serial" shell getprop ro.boot.qemu.avd_name 2>/dev/null | tr -d '\r')" || {
		echo "$label: CLEANUP RED — owned AVD $expected_avd unreachable at $serial; device state is unknown (a vanished device is restored by re-running, never assumed clean)" >&2
		return 1
	}
	if [ "$observed" != "$expected_avd" ]; then
		echo "$label: CLEANUP REFUSED — $serial now reports AVD '${observed:-unknown}', not the owned $expected_avd; refusing to clear another project's app data" >&2
		return 1
	fi

	# Only this app's data: the documented baseline every runner establishes.
	cleared="$(ADB_SERVER_SOCKET="$socket" timeout "$budget" adb -s "$serial" shell pm clear "$pkg" 2>/dev/null | tr -d '\r')" || {
		echo "$label: CLEANUP RED — clearing $pkg failed on the owned AVD; the device still holds this run's test data" >&2
		return 1
	}
	if [ "$cleared" != "Success" ]; then
		echo "$label: CLEANUP RED — owned app-state restore was not acknowledged (got '${cleared:-empty}')" >&2
		return 1
	fi

	# The reverse mapping is per-device run state, not app data; drop it so the
	# next run starts from the same baseline it establishes for itself.
	ADB_SERVER_SOCKET="$socket" timeout "$budget" adb -s "$serial" reverse --remove tcp:8081 >/dev/null 2>&1 || true
	return 0
}

# register_owned_device_cleanup <socket> <serial> <expected-avd> <package> <label> [<adb-timeout-seconds>]
#
# Installs a once-guarded EXIT trap that restores the owned AVD. Registration is
# the caller's promise that the run mutates device state; call it only AFTER the
# serial is resolved and ownership proven, so a refused placement never triggers
# a write. The trap runs on every exit path — green, red, `exit`, or an
# interrupt that unwinds through the shell's EXIT handling — and a failed
# restore forces a non-zero status, so a run can never report success while
# leaving its data behind.
#
# The once-guard matters: a runner may also call the restore explicitly for its
# terminal report, and the trap must not repeat the work afterwards.
register_owned_device_cleanup() {
	OWNED_CLEANUP_SOCKET="$1"
	OWNED_CLEANUP_SERIAL="$2"
	OWNED_CLEANUP_AVD="$3"
	OWNED_CLEANUP_PKG="$4"
	OWNED_CLEANUP_LABEL="$5"
	OWNED_CLEANUP_BUDGET="${6:-60}"
	OWNED_CLEANUP_DONE=0
	trap run_registered_owned_device_cleanup EXIT
}

# Invokes the registered restore at most once; usable directly from a runner's
# terminal report as well as from the trap.
run_registered_owned_device_cleanup() {
	[ "${OWNED_CLEANUP_DONE:-1}" -eq 0 ] || return 0
	OWNED_CLEANUP_DONE=1
	cleanup_owned_device_state \
		"${OWNED_CLEANUP_SOCKET:-}" "${OWNED_CLEANUP_SERIAL:-}" "${OWNED_CLEANUP_AVD:-}" \
		"${OWNED_CLEANUP_PKG:-}" "${OWNED_CLEANUP_LABEL:-device runner}" "${OWNED_CLEANUP_BUDGET:-60}" || exit 1
}
