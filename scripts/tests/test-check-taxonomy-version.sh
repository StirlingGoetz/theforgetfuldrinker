#!/usr/bin/env bash
# ATDD — Story 2.5 AC2 Then (G family, D-25-6 version-integrity gate; Coverage Plan G1–G4).
# Self-contained fixture trees under fixtures/check-taxonomy-version/ mirror the repo
# layout so ONE gate contract serves both the real invocation (repo root) and the fixtures:
#   GATE CONTRACT (pinned for DEV; re-anchor in one place with a recorded deviation):
#     check-taxonomy-version <root>  — scans <root>/apps/mobile/src/assets/data/
#       {distilleries,flavorLexicon,originOptions}.json; fingerprint = sha256 of the
#       committed file bytes (strictest: ANY byte change under an unchanged version is RED);
#       each artifact's own declared `version` must have a baseline row in
#       <same dir>/taxonomy-baseline.json shaped { "<artifact>": { "<version>": "<sha256>" } };
#         - hash mismatch under the declared version ⇒ non-zero exit + a "VIOLATION" line
#           naming the artifact AND its version;
#         - declared version ABSENT from the baseline (incl. empty/missing baseline) ⇒
#           NON-ZERO exit NAMING THE VACUITY — never green (no-false-green #2);
#       inert stale rows for UNdeclared versions are legal history (G2 carries some).
#     check-taxonomy-version --selftest  — the gate's OWN planted-drift pair + legal pair:
#       drift MUST bite, legal MUST pass; exit 0 only if both hold (anti-rot for the rot guard).
# STEP-4 RED SHAPE (binding, no-false-green #1): until DEV authors the harness in step 5,
# every G arm below FAILS LOUDLY naming the absent gate — a skip would be a test defect.

set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

GATE_SH="$REPO_ROOT/scripts/gates/check-taxonomy-version.sh"
GATE_MJS="$REPO_ROOT/scripts/gates/check-taxonomy-version.mjs"
FIX="$REPO_ROOT/scripts/tests/fixtures/check-taxonomy-version"

# ── NAMED RED (no-false-green #1): the D-25-6 harness is authored at step 5 (DEV wave).
# Deliberately NOT relying on expect.sh's gate-missing skip path: every arm names its own red.
if [ ! -e "$GATE_SH" ] && [ ! -e "$GATE_MJS" ]; then
	for arm in \
		"G1-planted-drift-red (drift fixture must bite naming artifact+version)" \
		"G2-legit-bump-green (bumped version + new baseline row must pass with counters)" \
		"G3-vacuity-named-red (empty/missing baseline must fail LOUDLY, never green)" \
		"G4-antirot-selftest (--selftest drift pair detected + legal pair passes)"
	do
		echo "FAIL [$arm]: NAMED RED — scripts/gates/check-taxonomy-version.{sh,mjs} ABSENT (the D-25-6 gate harness lands step 5, authored in the same wave as the artifacts + baseline); this arm fails loudly per no-false-green #1 and turns green only when DEV lands it" >&2
	done
	echo "FAIL [check-taxonomy-version gate (D-25-6)]: all four G arms red on the named precondition — harness absent at baseline by design" >&2
	exit 1
fi

# Harness exists (post-step-5): dispatch to whichever form landed + run the case matrix.
if [ -x "$GATE_SH" ]; then
	GATE="$GATE_SH"; RUNNER="bash"
else
	GATE="$GATE_MJS"; RUNNER="node"
fi

run_gate() { # <args...> → captures stdout+stderr; sets rc
	out="$("$RUNNER" "$GATE" "$@" 2>&1)"; rc=$?
}

expect_fail_naming_two() { # <target> <line-needle> <tokA> <tokB> <label> — both tokens on the SAME violation line
	local target="$1" line_needle="$2" tokA="$3" tokB="$4" label="$5"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("$label: expected FAIL but gate PASSED")
		return
	fi
	printf '%s' "$out" | grep -F -- "$line_needle" | grep -F -- "$tokA" | grep -qF -- "$tokB" \
		|| FAILURES+=("$label: failure output does not name BOTH '$tokA' AND '$tokB' on a '$line_needle' line")
}

# G1 — planted drift MUST bite, naming artifact + version (R-004).
run_gate "$FIX/drift"
if [ "$rc" -eq 0 ]; then
	FAILURES+=("G1-planted-drift-red: expected FAIL, gate PASSED — the planted drift was NOT caught (fingerprint logic rot)")
else
	expect_fail_naming_two "$FIX/drift" "VIOLATION" "distilleries" "1" "G1-planted-drift-red (must name artifact 'distilleries' + version 1)"
fi

# G2 — legitimate bump with the baseline row added in the same change passes, counters printed.
run_gate "$FIX/legit-bump"
if [ "$rc" -ne 0 ]; then
	FAILURES+=("G2-legit-bump-green: expected PASS (bumped version + new baseline row), got rc=$rc: $(printf '%s' "$out" | head -3)")
else
	for a in distilleries flavorLexicon originOptions; do
		printf '%s' "$out" | grep -qF -- "$a" || FAILURES+=("G2-legit-bump-green: counters do not evidence artifact '$a' was checked (non-vacuity canon — every arm prints what it scanned)")
	done
fi

# G3 — empty/missing baseline is a NAMED red, never green (no-false-green #2).
run_gate "$FIX/vacuous"
if [ "$rc" -eq 0 ]; then
	FAILURES+=("G3-vacuity-named-red: expected FAIL on the EMPTY baseline, gate PASSED — vacuity silently swallowed")
else
	printf '%s' "$out" | grep -qiF -- "baseline" || FAILURES+=("G3-vacuity-named-red: failure output does not name the vacuous 'baseline'")
fi

# G4 — anti-rot selftest (the rot guard for the rot guard; 2.4 extractor-triad precedent).
run_gate "--selftest"
if [ "$rc" -ne 0 ]; then
	FAILURES+=("G4-antirot-selftest: --selftest rc=$rc — its own planted-drift pair did not detect / legal pair failed (the gate's logic is rotting)")
else
	printf '%s' "$out" | grep -qiF -- "selftest" || FAILURES+=("G4-antirot-selftest: output does not evidence the selftest ran")
fi

summarize "check-taxonomy-version gate (D-25-6; G1–G4)"
