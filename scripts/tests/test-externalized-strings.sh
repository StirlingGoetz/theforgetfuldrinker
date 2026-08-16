#!/usr/bin/env bash
# ATDD — Story 2.2 AC3: externalized strings. Every user-facing string in app code
# is referenced by key from the single strings module (apps/mobile/src/strings/);
# the gate fails on planted hardcoded user-facing strings (JSX text nodes and the
# maintained user-facing prop list), stays green on keyed references, non-user-facing
# channels (className/testID/route paths/import specifiers), comment-quoted prose,
# the strings-module sanctuary, and excluded files (*.test.*, *.d.ts).
# Gate under test: scripts/gates/check-externalized-strings.sh (bash wrapper + .mjs lib,
# scripts/gates/lib/scan.mjs tokenizer — 2.1 gate conventions).
# Harness: bash + scripts/tests/lib/expect.sh (FAILURES accumulate; red reports every arm).
# Needle/vacuity guards (loop manual §3): planted needles are read from each fixture's
# needles.txt — they appear in NEITHER the gate source NOR this harness source; haystacks
# are proven present before greps; the named-emptiness phrase below is the gate's own
# vacuity-invariant wording (precedent: check-token-only-styling).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"
GATE="$REPO_ROOT/scripts/gates/check-externalized-strings.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

# Precondition (loop §3: fail loudly naming the precondition — never skip green).
# When the gate is absent every gate-arm short-circuits and the single named failure
# below is the ATDD red evidence: gate missing.
gate_exists "$GATE"

# --- P0: real repo tree is green (post-migration final state) -------------------
expect_pass "$GATE" "$REPO_ROOT" "repo: apps/mobile user-facing strings externalized (placeholder title migrated to the strings module)"

# --- P0: clean fixture — every legal form green ---------------------------------
expect_pass "$GATE" "$FIX/strings-clean" "fixture strings-clean: keyed refs + className/testID/href/import channels + comment prose + sanctuary + exclusions"

# --- P0: planted JSX-text violation FAILS naming file+value ----------------------
# Needles read from the fixture (single source): line 1 = planted value, line 2 = offending file.
JSX_NEEDLE_VALUE=""
JSX_NEEDLE_FILE=""
if [ "$GATE_MISSING" != 1 ]; then
	mapfile -t JSX_NEEDLES < "$FIX/strings-bad-jsx-text/needles.txt"
	JSX_NEEDLE_VALUE="${JSX_NEEDLES[0]:-}"
	JSX_NEEDLE_FILE="${JSX_NEEDLES[1]:-}"
	[ -n "$JSX_NEEDLE_VALUE" ] || FAILURES+=("fixture strings-bad-jsx-text: needles.txt line 1 (planted value) missing — needle guard")
	[ -n "$JSX_NEEDLE_FILE" ] || FAILURES+=("fixture strings-bad-jsx-text: needles.txt line 2 (offending file) missing — needle guard")
	# Guard: the planted value must actually exist in the planted file (haystack-present).
	grep -qF -- "$JSX_NEEDLE_VALUE" "$FIX/strings-bad-jsx-text/$JSX_NEEDLE_FILE" \
		|| FAILURES+=("fixture strings-bad-jsx-text: planted value absent from $JSX_NEEDLE_FILE — needle guard")
fi
expect_fail_named "$GATE" "$FIX/strings-bad-jsx-text" "$JSX_NEEDLE_VALUE" "fixture strings-bad-jsx-text: gate names the planted JSX text value"
expect_fail_named "$GATE" "$FIX/strings-bad-jsx-text" "$JSX_NEEDLE_FILE"  "fixture strings-bad-jsx-text: gate names the offending file"

# --- P0: planted a11y-prop violation FAILS naming file+value ---------------------
A11Y_NEEDLE_VALUE=""
A11Y_NEEDLE_FILE=""
if [ "$GATE_MISSING" != 1 ]; then
	mapfile -t A11Y_NEEDLES < "$FIX/strings-bad-a11y-prop/needles.txt"
	A11Y_NEEDLE_VALUE="${A11Y_NEEDLES[0]:-}"
	A11Y_NEEDLE_FILE="${A11Y_NEEDLES[1]:-}"
	[ -n "$A11Y_NEEDLE_VALUE" ] || FAILURES+=("fixture strings-bad-a11y-prop: needles.txt line 1 (planted value) missing — needle guard")
	[ -n "$A11Y_NEEDLE_FILE" ] || FAILURES+=("fixture strings-bad-a11y-prop: needles.txt line 2 (offending file) missing — needle guard")
	grep -qF -- "$A11Y_NEEDLE_VALUE" "$FIX/strings-bad-a11y-prop/$A11Y_NEEDLE_FILE" \
		|| FAILURES+=("fixture strings-bad-a11y-prop: planted value absent from $A11Y_NEEDLE_FILE — needle guard")
fi
expect_fail_named "$GATE" "$FIX/strings-bad-a11y-prop" "$A11Y_NEEDLE_VALUE" "fixture strings-bad-a11y-prop: gate names the planted user-facing prop value"
expect_fail_named "$GATE" "$FIX/strings-bad-a11y-prop" "$A11Y_NEEDLE_FILE"  "fixture strings-bad-a11y-prop: gate names the offending file"

# --- P1 matrix hardening (loop step 6a): remaining maintained props, alternate
# literal forms, and multi-line JSX text each fire individually ------------------
# Same triple-guard per fixture: both needles.txt lines present; planted value
# proven in the planted file before the gate assertion; value+file named.
for SPEC in \
	"strings-bad-a11y-hint|maintained prop accessibilityHint direct literal" \
	"strings-bad-placeholder|maintained prop placeholder direct literal" \
	"strings-bad-brace-form|attr={...} brace form of accessibilityLabel is still a direct literal" \
	"strings-bad-multiline-jsx|multi-line JSX text child cannot hide behind a line wrap"
do
	FX="${SPEC%%|*}"; FX_LABEL="${SPEC#*|}"
	FX_VALUE=""; FX_FILE=""
	if [ "$GATE_MISSING" != 1 ]; then
		mapfile -t FX_NEEDLES < "$FIX/$FX/needles.txt"
		FX_VALUE="${FX_NEEDLES[0]:-}"
		FX_FILE="${FX_NEEDLES[1]:-}"
		[ -n "$FX_VALUE" ] || FAILURES+=("fixture $FX: needles.txt line 1 (planted value) missing — needle guard")
		[ -n "$FX_FILE" ] || FAILURES+=("fixture $FX: needles.txt line 2 (offending file) missing — needle guard")
		grep -qF -- "$FX_VALUE" "$FIX/$FX/$FX_FILE" \
			|| FAILURES+=("fixture $FX: planted value absent from $FX_FILE — needle guard")
	fi
	expect_fail_named "$GATE" "$FIX/$FX" "$FX_VALUE" "fixture $FX ($FX_LABEL): gate names the planted value"
	expect_fail_named "$GATE" "$FIX/$FX" "$FX_FILE"  "fixture $FX ($FX_LABEL): gate names the offending file"
done

# --- P1 needle-leak guards (loop step 6a): no planted value leaks into gate or
# harness source (every expect_fail_named arm is a real sweep, never self-match)
GATE_LIB="$REPO_ROOT/scripts/gates/lib/check-externalized-strings.mjs"
[ -f "$GATE_LIB" ] || FAILURES+=("needle guards: gate lib missing: $GATE_LIB")
if [ "$GATE_MISSING" != 1 ]; then
	for NEEDLES_FILE in "$FIX"/strings-bad-*/needles.txt; do
		PLANTED="$(sed -n 1p "$NEEDLES_FILE")"
		[ -n "$PLANTED" ] || continue
		grep -qF -- "$PLANTED" "$GATE" "$GATE_LIB" \
			&& FAILURES+=("needle guards: planted value leaks into the gate source: $PLANTED")
		grep -qF -- "$PLANTED" "${BASH_SOURCE[0]}" \
			&& FAILURES+=("needle guards: planted value leaks into this harness source: $PLANTED")
	done 2>/dev/null
fi

# --- P1 record-proof (loop step 6a): the gate header's recorded evasion surface
# stays honest — concatenation/template-interpolation smuggling remains a KNOWN,
# documented evasion class (owned by constitution + PR review per network-ban /
# token-only precedent). This arm asserts the record, never silent erosion.
if [ -f "$GATE_LIB" ]; then
	grep -qF "Recorded evasion surface" "$GATE_LIB" \
		|| FAILURES+=("record-proof: gate lib header evasion-surface section vanished")
	grep -qF "CONCATENATION" "$GATE_LIB" \
		|| FAILURES+=("record-proof: concatenation evasion class must stay documented in the gate header")
	grep -qF "template" "$GATE_LIB" \
		|| FAILURES+=("record-proof: template-interpolation evasion class must stay documented in the gate header")
fi

# --- P1: named emptiness — zero scanned files is a violation, never a pass -------
expect_fail_named "$GATE" "$FIX/strings-empty" "no scannable source files" "fixture strings-empty: gate fails naming the emptiness (vacuity guard)"

# --- P1: counters visible — a green run prints a non-zero scanned-files count ----
if [ "$GATE_MISSING" != 1 ]; then
	clean_out="$(bash "$GATE" "$FIX/strings-clean" 2>&1)"; clean_rc=$?
	[ "$clean_rc" -eq 0 ] || FAILURES+=("counters: clean fixture must pass (rc=$clean_rc): $(printf '%s' "$clean_out" | head -3)")
	printf '%s' "$clean_out" | grep -qE "scanned [1-9][0-9]* source files" \
		|| FAILURES+=("counters: PASS output must print a non-zero 'scanned N source files' counter (vacuity-visible)")
fi

# --- P1: idempotence + [target-root] — identical verdicts across runs, fixture tree untouched
if [ "$GATE_MISSING" != 1 ]; then
	target="$FIX/strings-bad-jsx-text"
	tree_before="$(find "$target" -type f -exec cksum {} + | sort)"
	idem_out1="$(bash "$GATE" "$target" 2>&1)"; idem_rc1=$?
	idem_out2="$(bash "$GATE" "$target" 2>&1)"; idem_rc2=$?
	tree_after="$(find "$target" -type f -exec cksum {} + | sort)"
	[ "$idem_rc1" -ne 0 ] && [ "$idem_rc2" -ne 0 ] \
		|| FAILURES+=("idempotence: planted fixture must FAIL on both runs (rc1=$idem_rc1 rc2=$idem_rc2)")
	[ "$idem_out1" = "$idem_out2" ] \
		|| FAILURES+=("idempotence: double-run output differs — gate must be deterministic across runs of the same [target-root]")
	[ "$tree_before" = "$tree_after" ] \
		|| FAILURES+=("idempotence: gate mutated its [target-root] fixture tree (gates are read-only)")
fi

# --- P1 wiring: ci.yml hygiene loop names the gate explicitly (2.1 lesson) --------
CI_YML="$REPO_ROOT/.github/workflows/ci.yml"
if [ ! -f "$CI_YML" ]; then
	FAILURES+=("wiring: .github/workflows/ci.yml missing — gate-name wiring cannot be verified")
else
	# Haystack guards first: the hygiene loop section exists and names gates today.
	grep -qF "hygiene gates" "$CI_YML" \
		|| FAILURES+=("wiring: ci.yml hygiene-gates loop section not found (haystack guard)")
	grep -qF "check-token-only-styling" "$CI_YML" \
		|| FAILURES+=("wiring: ci.yml hygiene loop names no known gate (haystack guard)")
	grep -qF "check-externalized-strings" "$CI_YML" \
		|| FAILURES+=("wiring: .github/workflows/ci.yml hygiene loop must name check-externalized-strings (CI names gates explicitly)")
fi

summarize "check-externalized-strings gate (Story 2.2 AC3)"
