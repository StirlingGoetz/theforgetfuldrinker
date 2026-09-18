#!/usr/bin/env bash
# Story 5.2 automation expansion — scripts/tests guard for the GATE-1 palate copy
# gate (sibling of scripts/tests/test-check-palate-derivation-performance.sh, the
# gate-test precedent). The integration wrapper's scripts/gates/check-*.sh glob
# exercises ONLY the gate's main scan; the judge/whitelist/vacuity --selftest and
# the planted-violation red arms rode one-off DEV runs at implementation (story
# logs story-5.2-impl-gate-copy-selftest/-plant3/-plant10) and had no recurring
# automation. This guard proves all arms every integration run — the gate stays
# non-vacuous and its red arms stay named- VIOLATION demonstrations, never a
# silent pass.
#
# Pinned gate CLI contract (scripts/gates/check-palate-copy-thresholds.sh;
# auto-picked by scripts/dev/test-integration.sh's scripts/gates/check-*.sh glob
# and scripts/check-all.sh; NO workflow registration — owner-approved pause):
#   check-palate-copy-thresholds.sh [REPO_ROOT]
#     Main scan: token `3` NEVER appears in user-facing copy; token `10` only in
#     the whitelisted sharpening-line cell; non-vacuous counters printed; exit 0
#     only on PASS.
#   --selftest
#     Closed eight-case judge/parser/whitelist/vacuity selftest printing the
#     positive `checked=8` counter.
#   --plant 3|10
#     Planted-violation arm: a scratch copy table with the whitelisted cell PLUS
#     the planted violating cell must FAIL non-zero with a named VIOLATION:
#     naming the planted key and NEVER the whitelisted cell.
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-palate-copy-thresholds.sh"

require_gate() { # $1: arm label
	if [ ! -f "$gate" ]; then
		failures+=("palate copy gate missing (arm: $1) — expected at scripts/gates/check-palate-copy-thresholds.sh")
		return 1
	fi
	return 0
}

# Arm 1 (A-1): the main scan PASSes non-vacuously over the production copy
# surface with the whitelist line named (never vacuous, never whitelist-free).
if require_gate "main-scan"; then
	run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("copy gate main scan failed on the committed production surface: $run")
	printf '%s' "$run" | grep -qF 'PASS: palate-copy-thresholds' || failures+=("main scan did not PASS: $run")
	printf '%s' "$run" | grep -qF 'whitelist=sharpening-line-cell (token 10 only)' || failures+=("main scan receipt does not name the token-10 whitelist: $run")
	printf '%s' "$run" | grep -qE 'scanned [1-9][0-9]* source files' || failures+=("main scan is vacuous (zero source files scanned): $run")
	printf '%s' "$run" | grep -qE 'scanned .* [1-9][0-9]* copy-table cells' || failures+=("main scan is vacuous (zero copy-table cells parsed): $run")
fi

# Arm 2 (A-2): judge/parser/whitelist/vacuity semantics selftest — the positive
# eight-case counter is the non-vacuity proof (checked=8).
if require_gate "selftest"; then
	selftest="$(bash "$gate" --selftest 2>&1)" || failures+=("copy gate selftest failed: $selftest")
	printf '%s' "$selftest" | grep -qF 'checked=8' || failures+=("copy gate selftest lacks the positive eight-case counter: $selftest")
	printf '%s' "$selftest" | grep -qF 'PASS palate-copy-thresholds --selftest' || failures+=("copy gate selftest did not report its PASS receipt: $selftest")
fi

# Arms 3+4 (A-3/A-4): planted violations — a literal token `3` and a token `10`
# outside the whitelist each FAIL the gate with a named VIOLATION that names the
# planted key and never the whitelisted cell (the arm IS the red demonstration;
# its non-zero exit is the expected outcome, never a failure of this guard).
if require_gate "planted-3"; then
	planted3="$(bash "$gate" --plant 3 2>&1)" && failures+=("planted token-3 cell PASSED the gate (vacuous red arm): $planted3")
	printf '%s' "$planted3" | grep -qF 'VIOLATION' || failures+=("planted token-3 arm lacked a named VIOLATION: $planted3")
	printf '%s' "$planted3" | grep -qF 'plantedThrees' || failures+=("planted token-3 VIOLATION does not name the planted key: $planted3")
	printf '%s' "$planted3" | grep -qF 'in key "palateSharpeningLine"' && failures+=("planted token-3 arm flagged the whitelisted cell (whitelist never flagged): $planted3")
fi
if require_gate "planted-10"; then
	planted10="$(bash "$gate" --plant 10 2>&1)" && failures+=("planted token-10 cell PASSED the gate (vacuous red arm): $planted10")
	printf '%s' "$planted10" | grep -qF 'VIOLATION' || failures+=("planted token-10 arm lacked a named VIOLATION: $planted10")
	printf '%s' "$planted10" | grep -qF 'plantedTens' || failures+=("planted token-10 VIOLATION does not name the planted key: $planted10")
	printf '%s' "$planted10" | grep -qF 'in key "palateSharpeningLine"' && failures+=("planted token-10 arm flagged the whitelisted cell (whitelist never flagged): $planted10")
fi

# Arm 5 (A-5): the lane stays typed static copy evidence — the gate output never
# claims native/device/frame evidence (the 4.1 receipts and RQ-4.1 stay untouched).
if require_gate "receipt"; then
	run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("receipt arm could not run the gate: $run")
	printf '%s' "$run" | grep -qiE 'native|emulator|maestro|gfxinfo' && failures+=("the copy gate must stay a headless static lane (native/device claim found): $run")
fi

if [ "${#failures[@]}" -gt 0 ]; then
	printf 'FAIL test-check-palate-copy-thresholds (%s arms failed):\n' "${#failures[@]}" >&2
	for failure in "${failures[@]}"; do
		printf '  - %s\n' "$failure" >&2
	done
	exit 1
fi
echo "PASS test-check-palate-copy-thresholds"
