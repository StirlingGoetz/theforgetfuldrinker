#!/usr/bin/env bash
# ATDD — Story 2.2→3.1: externalized strings. Every user-facing string in app and
# shared-UI production code is caller/key supplied from the app strings boundary;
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
. "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || { echo "FAIL [externalized strings]: workflow definition locations are ambiguous" >&2; exit 1; }
GATE="$REPO_ROOT/scripts/gates/check-externalized-strings.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures"

# Precondition (loop §3: fail loudly naming the precondition — never skip green).
# When the gate is absent every gate-arm short-circuits and the single named failure
# below is the ATDD red evidence: gate missing.
gate_exists "$GATE"

# --- P0: real repo tree is green (post-migration final state) -------------------
expect_pass "$GATE" "$REPO_ROOT" "repo: app and shared-UI user-facing strings externalized"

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

# --- P1: shared UI dynamic accessibilityLabel flows reject local copy without
# rejecting the caller-supplied localized value used by the same composition.
# Needles: standalone literal, composed literal, offending file. Exactly two
# diagnostics prove both mutants fire and the caller value does not overreach.
SHARED_A11Y_STANDALONE=""
SHARED_A11Y_COMPOSED=""
SHARED_A11Y_FILE=""
if [ "$GATE_MISSING" != 1 ]; then
	mapfile -t SHARED_A11Y_NEEDLES < "$FIX/strings-bad-shared-ui-a11y/needles.txt"
	SHARED_A11Y_STANDALONE="${SHARED_A11Y_NEEDLES[0]:-}"
	SHARED_A11Y_COMPOSED="${SHARED_A11Y_NEEDLES[1]:-}"
	SHARED_A11Y_FILE="${SHARED_A11Y_NEEDLES[2]:-}"
	[ -n "$SHARED_A11Y_STANDALONE" ] || FAILURES+=("fixture strings-bad-shared-ui-a11y: standalone planted value missing — needle guard")
	[ -n "$SHARED_A11Y_COMPOSED" ] || FAILURES+=("fixture strings-bad-shared-ui-a11y: composed planted value missing — needle guard")
	[ -n "$SHARED_A11Y_FILE" ] || FAILURES+=("fixture strings-bad-shared-ui-a11y: offending file missing — needle guard")
	for PLANTED in "$SHARED_A11Y_STANDALONE" "$SHARED_A11Y_COMPOSED"; do
		grep -qF -- "$PLANTED" "$FIX/strings-bad-shared-ui-a11y/$SHARED_A11Y_FILE" \
			|| FAILURES+=("fixture strings-bad-shared-ui-a11y: planted value absent from $SHARED_A11Y_FILE — needle guard")
	done
fi
expect_fail_named "$GATE" "$FIX/strings-bad-shared-ui-a11y" "$SHARED_A11Y_STANDALONE" "fixture strings-bad-shared-ui-a11y: dynamic standalone accessibilityLabel literal is diagnosed"
expect_fail_named "$GATE" "$FIX/strings-bad-shared-ui-a11y" "$SHARED_A11Y_COMPOSED" "fixture strings-bad-shared-ui-a11y: dynamic composed accessibilityLabel literal is diagnosed"
expect_fail_named "$GATE" "$FIX/strings-bad-shared-ui-a11y" "$SHARED_A11Y_FILE" "fixture strings-bad-shared-ui-a11y: dynamic accessibilityLabel diagnostics name the offending file"
expect_fail_named "$GATE" "$FIX/strings-bad-shared-ui-a11y" "hardcoded shared-UI string flows through local composition into 'accessibilityLabel'" "fixture strings-bad-shared-ui-a11y: dynamic accessibilityLabel uses the flow-specific diagnostic"
if [ "$GATE_MISSING" != 1 ]; then
	shared_a11y_out="$(bash "$GATE" "$FIX/strings-bad-shared-ui-a11y" 2>&1)"; shared_a11y_rc=$?
	[ "$shared_a11y_rc" -ne 0 ] \
		|| FAILURES+=("fixture strings-bad-shared-ui-a11y: dynamic literal mutants must fail")
	shared_a11y_count="$(printf '%s\n' "$shared_a11y_out" | grep -cF "VIOLATION: externalized-strings: $SHARED_A11Y_FILE:" || true)"
	[ "$shared_a11y_count" -eq 2 ] \
		|| FAILURES+=("fixture strings-bad-shared-ui-a11y: expected exactly 2 dynamic literal diagnostics, got $shared_a11y_count")
fi

# --- P1: Unicode letter/number semantics cover non-Latin shared-UI copy in both
# direct JSX and local-composition accessibility flows. Exact two diagnostics
# prove each planted channel fires once without ASCII being required.
UNICODE_DIRECT=""
UNICODE_COMPOSED=""
UNICODE_FILE=""
if [ "$GATE_MISSING" != 1 ]; then
	mapfile -t UNICODE_NEEDLES < "$FIX/strings-bad-shared-ui-unicode/needles.txt"
	UNICODE_DIRECT="${UNICODE_NEEDLES[0]:-}"
	UNICODE_COMPOSED="${UNICODE_NEEDLES[1]:-}"
	UNICODE_FILE="${UNICODE_NEEDLES[2]:-}"
	for PLANTED in "$UNICODE_DIRECT" "$UNICODE_COMPOSED"; do
		[ -n "$PLANTED" ] || FAILURES+=("fixture strings-bad-shared-ui-unicode: planted value missing — needle guard")
		grep -qF -- "$PLANTED" "$FIX/strings-bad-shared-ui-unicode/$UNICODE_FILE" \
			|| FAILURES+=("fixture strings-bad-shared-ui-unicode: planted value absent from $UNICODE_FILE — needle guard")
	done
	unicode_out="$(bash "$GATE" "$FIX/strings-bad-shared-ui-unicode" 2>&1)"; unicode_rc=$?
	[ "$unicode_rc" -ne 0 ] \
		|| FAILURES+=("fixture strings-bad-shared-ui-unicode: non-Latin literal mutants must fail")
	for PLANTED in "$UNICODE_DIRECT" "$UNICODE_COMPOSED" "$UNICODE_FILE"; do
		printf '%s\n' "$unicode_out" | grep -qF -- "$PLANTED" \
			|| FAILURES+=("fixture strings-bad-shared-ui-unicode: exact diagnostic missing $PLANTED")
	done
	unicode_count="$(printf '%s\n' "$unicode_out" | grep -cF "VIOLATION: externalized-strings: $UNICODE_FILE:" || true)"
	[ "$unicode_count" -eq 2 ] \
		|| FAILURES+=("fixture strings-bad-shared-ui-unicode: expected exactly 2 diagnostics, got $unicode_count")
fi

# --- P1 narrowing/discovery arms (loop step 8, reviews EC-1/BH-2/BH-3): channel 1
# is slash-anchored — generic/type-argument adjacency and comparison operators
# (bare or inside expression braces) on copy-free code must stay GREEN, and the
# two new planted classes must FAIL. Same triple-guard per planted fixture.
expect_pass "$GATE" "$FIX/strings-clean-generics" "fixture strings-clean-generics: useRef<View> generic/type-arg adjacency on copy-free code stays green (channel-1 slash anchor)"
expect_pass "$GATE" "$FIX/strings-clean-comparison-braced" "fixture strings-clean-comparison-braced: bare + braced comparisons on copy-free code stay green (channel-1 slash anchor)"
for SPEC in \
	"strings-bad-braced-literal|bare literal spanning an entire JSX expression-brace pair fires (channel 1.5; EC-2/BH-5)" \
	"strings-bad-jsx-apostrophes|ASCII-apostrophe JSX text fires with the value reported byte-intact (contraction-safe tokenizer; EC-4/BH-6)"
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
	NEEDLE_SWEPT=0
	for NEEDLES_FILE in "$FIX"/strings-bad-*/needles.txt; do
		mapfile -t PLANTED_NEEDLES < "$NEEDLES_FILE"
		NEEDLE_LAST_INDEX=$((${#PLANTED_NEEDLES[@]} - 1))
		for ((NEEDLE_INDEX = 0; NEEDLE_INDEX < NEEDLE_LAST_INDEX; NEEDLE_INDEX++)); do
			PLANTED="${PLANTED_NEEDLES[$NEEDLE_INDEX]}"
			[ -n "$PLANTED" ] || continue
			grep -qF -- "$PLANTED" "$GATE" "$GATE_LIB" \
				&& FAILURES+=("needle guards: planted value leaks into the gate source: $PLANTED")
			grep -qF -- "$PLANTED" "${BASH_SOURCE[0]}" \
				&& FAILURES+=("needle guards: planted value leaks into this harness source: $PLANTED")
			NEEDLE_SWEPT=$((NEEDLE_SWEPT + 1))
		done
	done 2>/dev/null
	[ "$NEEDLE_SWEPT" -ge 1 ] \
		|| FAILURES+=("needle guards: zero strings-bad-* needles swept — the guard itself is vacuous (named non-vacuity)")
	# Own counter (loop step 8, BH-12): vacuity backstopped directly, not only indirectly.
	echo "needle-leak guard: swept $NEEDLE_SWEPT planted needles across gate wrapper + gate lib + harness source (0 leaks required)"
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
	# --- record-proof extension (loop step 8, reviews BH-2/3/4/5/6 = EC-1/2/3/4):
	# the per-channel record names every probe-proven class, fixed or residual, so
	# the header cannot silently drift from the gate's real behavior. Each phrase
	# below names a class the step-8 probes enumerated; deleting the DOC fails red.
	grep -qF "slash" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel-1 slash-anchor narrowing (generics/comparison silence) must stay documented")
	grep -qF "sibling element" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel-1 sibling-element blind spot must stay documented")
	grep -qF "EXPRESSION-BRACE LITERAL" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel 1.5 bare expression-brace literal detection must stay documented")
	grep -qF "EXPRESSION-POSITIONED" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel-2 expression-positioned literal evasion class must stay documented")
	grep -qF "COMMENT-POSITIONED" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel-2 comment-positioned literal evasion class must stay documented")
	grep -qF "96-char" "$GATE_LIB" \
		|| FAILURES+=("record-proof: channel-2 96-char window boundary (76 fires / 77 escapes) must stay documented")
	grep -qF "accessibilityLabel simple-identifier flow" "$GATE_LIB" \
		|| FAILURES+=("record-proof: shared-UI dynamic accessibilityLabel local-binding exception must stay documented")
	grep -qF "CONTRACTION-SAFE" "$GATE_LIB" \
		|| FAILURES+=("record-proof: contraction-safe tokenizer + raw-slice apostrophe fidelity record must stay documented")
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
CI_YML="$REPO_ROOT/$WORKFLOW_DIR/ci.yml"
if [ ! -f "$CI_YML" ]; then
	FAILURES+=("wiring: $WORKFLOW_DIR/ci.yml missing — gate-name wiring cannot be verified")
else
	# Haystack guards first: the hygiene loop section exists and names gates today.
	grep -qF "hygiene gates" "$CI_YML" \
		|| FAILURES+=("wiring: ci.yml hygiene-gates loop section not found (haystack guard)")
	grep -qF "check-token-only-styling" "$CI_YML" \
		|| FAILURES+=("wiring: ci.yml hygiene loop names no known gate (haystack guard)")
	grep -qF "check-externalized-strings" "$CI_YML" \
		|| FAILURES+=("wiring: $WORKFLOW_DIR/ci.yml hygiene loop must name check-externalized-strings (CI names gates explicitly)")
fi

summarize "check-externalized-strings gate (Story 2.2 AC3)"
