#!/usr/bin/env bash
# Behavioural arms for the shared device-state restore lib
# (scripts/e2e/lib/device-cleanup.sh) — the half of the self-cleaning contract a
# static gate cannot prove.
#
# check-device-test-cleanup.sh proves every mutating runner BINDS the restore on
# an exit path. This test proves the restore itself behaves: it clears only the
# owned app's data, refuses a recycled serial, and reports every inability to
# restore as a named failure instead of passing silently. A fake `adb` on PATH
# makes the assertions device-free and deterministic.
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
LIB="$REPO_ROOT/scripts/e2e/lib/device-cleanup.sh"
FAILURES=()

[ -f "$LIB" ] || {
	echo "device-cleanup restore lib is absent: $LIB" >&2
	exit 1
}

tmp="$(mktemp -d)"
cleanup() {
	local rc=$?
	rm -rf "$tmp"
	exit "$rc"
}
trap cleanup EXIT

mkdir -p "$tmp/bin"
cat >"$tmp/bin/adb" <<'FAKE_ADB'
#!/usr/bin/env bash
printf '%s\n' "$*" >>"$FAKE_LOG"
case "$*" in
	*"getprop ro.boot.qemu.avd_name"*) printf '%s\r\n' "${FAKE_AVD:-Pixel_9_Pro_XL_015}" ;;
	*"pm clear"*) printf '%s\r\n' "${FAKE_CLEAR:-Success}" ;;
	*) exit 0 ;;
esac
FAKE_ADB
chmod +x "$tmp/bin/adb"
PATH="$tmp/bin:$PATH"
export PATH FAKE_LOG
# shellcheck source=/dev/null
LIB_PATH="$LIB"
export LIB_PATH
. "$LIB"

# --- Arm 1: the owned device is restored, and only this app's data is cleared.
: >"$tmp/owned.log"
FAKE_LOG="$tmp/owned.log" cleanup_owned_device_state \
	tcp:host:5037 emulator-5554 Pixel_9_Pro_XL_015 com.forgetfuldrinker "owned" >/dev/null 2>&1 ||
	FAILURES+=("owned-device restore reported failure")
grep -qF 'pm clear com.forgetfuldrinker' "$tmp/owned.log" ||
	FAILURES+=("restore did not clear the app package")
grep -qF 'reverse --remove tcp:8081' "$tmp/owned.log" ||
	FAILURES+=("restore did not drop the run's reverse mapping")
# Every recorded clear must name the owned package (plain string match — no
# lookahead regex, which silently matched nothing and hid a real regression).
awk '/pm clear/ && $0 !~ /pm clear com\.forgetfuldrinker$/ { bad = 1 } END { exit bad }' "$tmp/owned.log" ||
	FAILURES+=("restore cleared a package other than the owned app")

# --- Arm 2: a recycled serial is refused and never cleared.
: >"$tmp/foreign.log"
out="$(FAKE_LOG="$tmp/foreign.log" FAKE_AVD=Pixel_9_Pro_XL_010 cleanup_owned_device_state \
	tcp:host:5037 emulator-5556 Pixel_9_Pro_XL_015 com.forgetfuldrinker "foreign" 2>&1)"
rc=$?
[ "$rc" -eq 1 ] || FAILURES+=("foreign-AVD restore did not fail closed (rc=$rc)")
grep -qF 'pm clear' "$tmp/foreign.log" &&
	FAILURES+=("restore cleared another project's app data")
printf '%s' "$out" | grep -qF 'CLEANUP REFUSED' ||
	FAILURES+=("foreign-AVD refusal was not named")

# --- Arm 3: an unacknowledged clear is a named failure, never a silent pass.
out="$(FAKE_LOG="$tmp/unacked.log" FAKE_CLEAR=Error cleanup_owned_device_state \
	tcp:host:5037 emulator-5554 Pixel_9_Pro_XL_015 com.forgetfuldrinker "unacked" 2>&1)"
rc=$?
[ "$rc" -eq 1 ] || FAILURES+=("unacknowledged clear did not fail (rc=$rc)")
printf '%s' "$out" | grep -qF 'CLEANUP RED' ||
	FAILURES+=("unacknowledged clear was not named")

# --- Arm 4: a restore called without a resolved serial reports unknown state.
out="$(cleanup_owned_device_state tcp:host:5037 "" Pixel_9_Pro_XL_015 com.forgetfuldrinker "noserial" 2>&1)"
rc=$?
[ "$rc" -eq 1 ] || FAILURES+=("serial-less restore did not fail (rc=$rc)")
printf '%s' "$out" | grep -qF 'restore was called without' ||
	FAILURES+=("serial-less restore was not named")

# --- Arm 5: the registration installs a live EXIT trap that restores.
tmp_runner="$tmp/registered.sh"
cat >"$tmp_runner" <<'REGISTERED'
set -uo pipefail
. "$LIB_PATH"
register_owned_device_cleanup "$1" "$2" "$3" "$4" "registered"
{
	echo "started"
	exit 0
}
REGISTERED
: >"$tmp/registered.log"
FAKE_LOG="$tmp/registered.log" FAKE_AVD=Pixel_9_Pro_XL_015 \
	bash "$tmp_runner" tcp:host:5037 emulator-5554 Pixel_9_Pro_XL_015 com.forgetfuldrinker >/dev/null 2>&1
grep -qF 'pm clear com.forgetfuldrinker' "$tmp/registered.log" ||
	FAILURES+=("registered cleanup did not restore on a normal exit")

# --- Arm 6: a run that fails still restores (the red-arm case).
: >"$tmp/failing.log"
FAKE_LOG="$tmp/failing.log" FAKE_AVD=Pixel_9_Pro_XL_015 \
	bash -c '. "$1"; register_owned_device_cleanup "$2" "$3" "$4" "$5" "failing"; exit 7' _ \
	"$LIB" tcp:host:5037 emulator-5554 Pixel_9_Pro_XL_015 com.forgetfuldrinker >/dev/null 2>&1
rc=$?
[ "$rc" -eq 7 ] || FAILURES+=("failing run lost its own exit status through the trap (rc=$rc)")
grep -qF 'pm clear com.forgetfuldrinker' "$tmp/failing.log" ||
	FAILURES+=("a red arm left its device state behind")

# --- Arm 7: an unrestorable device forces a non-zero exit, never a silent leak.
: >"$tmp/unrestorable.log"
FAKE_LOG="$tmp/unrestorable.log" FAKE_AVD=Pixel_9_Pro_XL_015 FAKE_CLEAR=Error \
	bash -c '. "$1"; register_owned_device_cleanup "$2" "$3" "$4" "$5" "unrestorable"; exit 0' _ \
	"$LIB" tcp:host:5037 emulator-5554 Pixel_9_Pro_XL_015 com.forgetfuldrinker >/dev/null 2>&1
rc=$?
[ "$rc" -ne 0 ] || FAILURES+=("a run that could not restore still reported success")

if [ "${#FAILURES[@]}" -ne 0 ]; then
	printf 'FAIL: %s\n' "${FAILURES[@]}" >&2
	exit 1
fi
echo "PASS: device-cleanup restore lib: arms=7 (owned restore, foreign refusal, unacknowledged clear, unresolved serial, registered trap, red-arm restore, unrestorable fails closed)"
