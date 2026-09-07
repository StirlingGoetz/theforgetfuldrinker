#!/usr/bin/env bash
# Quota-probe fail-closed contract (loop §4 telemetry; provider capacity channel).
# Offline determinism: the happy path (a live GET against api.synthetic.new) is
# intentionally NOT exercised here — CI proves the guardrails, the next story's
# preflight proves the live channel. Usage: test-quota-probe.sh
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
PROBE="$SCRIPT_DIR/../dev/quota-probe.mjs"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
FAILURES=()

expect_fail() {
	local label="$1" keyfile="$2" secret="$3"
	local out rc
	out="$("$REPO_ROOT/scripts/dev/quota-probe.mjs" --out "$TMP/out-$label.json" --key-file "$keyfile" 2>&1)"
	rc=$?
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("$label: expected nonzero exit, got 0")
	fi
	if [ -f "$TMP/out-$label.json" ]; then
		FAILURES+=("$label: fail-closed run must not persist a snapshot")
	fi
	if [ -n "$secret" ] && printf '%s' "$out" | grep -qF "$secret"; then
		FAILURES+=("$label: output leaked credential material")
	fi
}

# 1. Missing credential file -> nonzero, nothing persisted.
expect_fail "missing" "$TMP/absent-key" ""

# 2. Wrong mode (0644) -> nonzero, secret never echoed.
DUMMY="sk-synthetic-TEST-0123456789abcdef"
printf '%s' "$DUMMY" > "$TMP/loose-key"
chmod 0644 "$TMP/loose-key"
expect_fail "loose-mode" "$TMP/loose-key" "$DUMMY"

# 3. Empty file (mode 0600) -> nonzero.
: > "$TMP/empty-key"
chmod 0600 "$TMP/empty-key"
expect_fail "empty" "$TMP/empty-key" ""

# 4. Missing --out is an argument-contract failure, before any credential work.
out="$("$REPO_ROOT/scripts/dev/quota-probe.mjs" 2>&1)"
rc=$?
if [ "$rc" -eq 0 ]; then
	FAILURES+=("arg-contract: expected nonzero exit without --out")
fi

# 5. Unexpected argument rejected.
out="$("$REPO_ROOT/scripts/dev/quota-probe.mjs" --wander --out "$TMP/x.json" 2>&1)"
rc=$?
if [ "$rc" -eq 0 ]; then
	FAILURES+=("arg-contract: expected nonzero exit on unknown flag")
fi

# 6. The probe never reads credentials from argv values or env VALUES: the env
#    knob is a PATH only. Assert a value-bearing env var is ignored (falls back
#    to the default path, which is absent here, so the run must fail closed
#    without treating the value as a key).
out="$(SYNTHETIC_QUOTAS_KEY_FILE="$DUMMY" "$REPO_ROOT/scripts/dev/quota-probe.mjs" --out "$TMP/out-envvalue.json" 2>&1)"
rc=$?
if [ "$rc" -eq 0 ]; then
	FAILURES+=("env-contract: env var must be a path, not a key value")
fi
if printf '%s' "$out" | grep -qF "$DUMMY"; then
	FAILURES+=("env-contract: output leaked credential material")
fi
if [ -f "$TMP/out-envvalue.json" ]; then
	FAILURES+=("env-contract: fail-closed run must not persist a snapshot")
fi

if [ "${#FAILURES[@]}" -gt 0 ]; then
	printf 'FAIL [test-quota-probe.sh]\n'
	for f in "${FAILURES[@]}"; do printf '  - %s\n' "$f"; done
	exit 1
fi
printf 'PASS [test-quota-probe.sh]\n'
