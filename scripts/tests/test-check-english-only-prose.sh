#!/usr/bin/env bash
# Recurring guard for the repository prose language gate (2026-12-10 founder
# rule): the integration wrapper's check-*.sh glob runs only the gate's main
# scan, so this guard exercises the detector selftest and every planted red arm
# on each integration pass. A gate that silently stopped detecting Han, kana,
# hangul, path offenders or a broken allowlist would fail HERE.
#
# Pinned gate CLI contract (scripts/gates/check-english-only-prose.sh):
#   [REPO_ROOT]  main scan over the tracked publishable corpus
#   --selftest   closed twelve-case detector/allowlist/vacuity proof (`checked=12`)
#   --plant prose|path|allowlist  planted red arms (non-zero with named VIOLATION:)
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-english-only-prose.sh"

require_gate() { # $1: arm label
	if [ ! -f "$gate" ]; then
		failures+=("prose language gate missing (arm: $1) — expected at scripts/gates/check-english-only-prose.sh")
		return 1
	fi
	return 0
}

# Arm 1: the real corpus passes with non-vacuous counters and all five fixtures
# allowlisted; zero judged occurrences is the green assertion.
if require_gate "main-scan"; then
	run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("prose gate main scan failed on the committed corpus: $run")
	printf '%s' "$run" | grep -qF 'PASS: english-only-prose' || failures+=("main scan did not PASS: $run")
	printf '%s' "$run" | grep -qE 'scanned [1-9][0-9]* tracked text files' || failures+=("main scan is vacuous (zero tracked text files scanned): $run")
	printf '%s' "$run" | grep -qF 'allowlisted=5' || failures+=("main scan does not bind the five-fixture allowlist: $run")
	printf '%s' "$run" | grep -qF 'judged-occurrences=0' || failures+=("main scan reported judged occurrences on the committed corpus: $run")
fi

# Arm 2: closed detector/allowlist/vacuity selftest with the positive counter.
if require_gate "selftest"; then
	selftest="$(bash "$gate" --selftest 2>&1)" || failures+=("prose gate selftest failed: $selftest")
	printf '%s' "$selftest" | grep -qF 'checked=12' || failures+=("selftest lacks the positive twelve-case counter: $selftest")
	printf '%s' "$selftest" | grep -qF 'PASS: english-only-prose: --selftest' || failures+=("selftest did not report its PASS receipt: $selftest")
fi

# Arm 3: a planted prose line proves all four script classes are named.
if require_gate "planted-prose"; then
	planted="$(bash "$gate" --plant prose 2>&1)" && failures+=("planted prose arm PASSED the gate (vacuous red arm): $planted")
	for needle in 'Han U+6F22' 'Hiragana U+3042' 'Katakana U+30A2' 'Hangul U+D55C'; do
		printf '%s' "$planted" | grep -qF -- "$needle" || failures+=("planted prose arm does not name $needle: $planted")
	done
fi

# Arm 4: a Han file path fails (paths are judged, not only file content).
if require_gate "planted-path"; then
	planted="$(bash "$gate" --plant path 2>&1)" && failures+=("planted path arm PASSED the gate (vacuous red arm): $planted")
	printf '%s' "$planted" | grep -qF 'file path carries Han U+6F22' || failures+=("planted path arm does not name the path offender: $planted")
fi

# Arm 5: a missing allowlist binding fails closed (never a silent skip).
if require_gate "planted-allowlist"; then
	planted="$(bash "$gate" --plant allowlist 2>&1)" && failures+=("planted allowlist arm PASSED the gate (fail-closed whitelist broken): $planted")
	printf '%s' "$planted" | grep -qF 'allowlist fails closed' || failures+=("planted allowlist arm lacks the fail-closed violation: $planted")
fi

if [ "${#failures[@]}" -gt 0 ]; then
	printf 'FAIL test-check-english-only-prose (%s arms failed):\n' "${#failures[@]}" >&2
	for failure in "${failures[@]}"; do
		printf '  - %s\n' "$failure" >&2
	done
	exit 1
fi
echo "PASS test-check-english-only-prose"
