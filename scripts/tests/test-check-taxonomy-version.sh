#!/usr/bin/env bash
# ATDD — Story 2.5 AC2 Then (G family, D-25-6 version-integrity gate; Coverage Plan G1–G4).
# Step-6a expansion (loop step 6a, automation-expansion-story-2-5.md): G5–G7 add the two
# declared-row semantics the original four arms did not pin — baseline-extra-row handling
# (stale rows for UNDECLARED versions are inert history and can NEVER satisfy the contract;
# a missing artifact key is its own named vacuity) and version-skip behavior (a v1→v3 jump
# whose skipped-to row never lands is RED naming artifact+skipped-to-version; landing the
# row in the same change over preserved stale history is GREEN). Both match what the gate
# ACTUALLY promises per its pinned contract above, not an idealized version.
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
GATE_MJS="$REPO_ROOT/scripts/gates/lib/check-taxonomy-version.mjs"
FIX="$REPO_ROOT/scripts/tests/fixtures/check-taxonomy-version"

# ── NAMED RED (no-false-green #1): the D-25-6 harness is authored at step 5 (DEV wave).
# Deliberately NOT relying on expect.sh's gate-missing skip path: every arm names its own red.
if [ ! -e "$GATE_SH" ] && [ ! -e "$GATE_MJS" ]; then
	for arm in \
		"G1-planted-drift-red (drift fixture must bite naming artifact+version)" \
		"G2-legit-bump-green (bumped version + new baseline row must pass with counters)" \
		"G3-vacuity-named-red (empty/missing baseline must fail LOUDLY, never green)" \
		"G4-antirot-selftest (--selftest drift pair detected + legal pair passes)" \
		"G5-extra-baseline-semantics (stale rows for undeclared versions are inert; an unsatisfied declared version is a NAMED vacuity — never green)" \
		"G6-version-skip-red (a v1→v3 jump whose skipped-to row never lands must be RED naming artifact+skipped-to version)" \
		"G7-legit-version-skip-green (the skipped-to row landing with the change over preserved stale history must pass with counters)"
	do
		echo "FAIL [$arm]: NAMED RED — scripts/gates/check-taxonomy-version.{sh,mjs} ABSENT (the D-25-6 gate harness lands step 5, authored in the same wave as the artifacts + baseline); this arm fails loudly per no-false-green #1 and turns green only when DEV lands it" >&2
	done
	echo "FAIL [check-taxonomy-version gate (D-25-6)]: all seven G arms red on the named precondition — harness absent at baseline by design" >&2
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

# G5 — baseline-extra-row semantics (step 6a): stale rows for UNDECLARED versions are inert
# history and can NEVER satisfy the declared version's contract; a missing artifact key is its
# own named vacuity. One tree carries all three sub-cases: distilleries' key present but holding
# ONLY a stale v2 row (declared v1 absent ⇒ 'declared version ABSENT'); flavorLexicon's key
# ENTIRELY absent from the baseline (⇒ 'artifact key ABSENT'); originOptions' declared v1 row
# matching with an extra stale v2 row riding along (⇒ must NOT be flagged — counters sha=match).
run_gate "$FIX/extra-baseline"
if [ "$rc" -eq 0 ]; then
	FAILURES+=("G5-extra-baseline-semantics: expected FAIL — unsatisfiable declared versions passed green (stale rows or absent keys silently swallowed)")
else
	expect_fail_naming_two "$FIX/extra-baseline" "VIOLATION" "distilleries" "declared version ABSENT" \
		"G5a distilleries: key present but its declared v1 row absent — the stale v2 row must not satisfy (vacuity, never green)"
	expect_fail_naming_two "$FIX/extra-baseline" "VIOLATION" "flavorLexicon" "artifact key ABSENT" \
		"G5b flavorLexicon: artifact key entirely missing from a present baseline — the other named vacuity class"
	if printf '%s' "$out" | grep -F -- "VIOLATION" | grep -qF -- "originOptions"; then
		FAILURES+=("G5c originOptions: a matching declared row + inert stale rows must NOT be flagged — extra baseline rows are legal history")
	fi
	printf '%s' "$out" | grep -F -- "originOptions" | grep -qF -- "sha=match" \
		|| FAILURES+=("G5c originOptions: counters do not evidence the declared row matched (the positive observable that stale rows are inert)")
	printf '%s' "$out" | grep -qF -- "check-taxonomy-version: FAIL — 2 violation(s), 3 artifact(s) checked" \
		|| FAILURES+=("G5 summary counter: expected EXACTLY 'FAIL — 2 violation(s), 3 artifact(s) checked' (two named vacuities, all three artifacts scanned — vacuity visible)")
fi

# G6 — version-skip red (step 6a): a v1→v3 jump whose skipped-to row never lands must be RED —
# the declared version's contract is 'its OWN row in this change'; preserved history rows for
# v1/v2 are legal but cannot stand in for it. All three artifacts skip to v3 with only stale
# v1+v2 rows present ⇒ each VIOLATION names artifact + skipped-to version v3.
run_gate "$FIX/version-skip"
if [ "$rc" -eq 0 ]; then
	FAILURES+=("G6-version-skip-red: expected FAIL — a skipped-to version with no baseline row passed green (the AC2 CI clause is defeated by skips)")
else
	for a in distilleries flavorLexicon originOptions; do
		printf '%s' "$out" | grep -qF -- "VIOLATION: $a v3:" \
			|| FAILURES+=("G6 $a: no VIOLATION line naming artifact '$a' + skipped-to version v3 (the gate must name what it rejects)")
	done
	printf '%s' "$out" | grep -qF -- "check-taxonomy-version: FAIL — 3 violation(s), 3 artifact(s) checked" \
		|| FAILURES+=("G6 summary counter: expected EXACTLY 'FAIL — 3 violation(s), 3 artifact(s) checked' (every skipped artifact named, all three scanned)")
fi

# G7 — legit version-skip green (step 6a): the red sibling's twin over BYTE-IDENTICAL artifact
# bytes (same shas as $FIX/version-skip — verified by this arm's fixture self-check below) with
# the skipped-to v3 row landed in the same change and stale v1+v2 rows preserved ⇒ PASS, every
# counter evidencing version=3 sha=match. The green is earned over a history-carrying baseline.
run_gate "$FIX/legit-version-skip"
if [ "$rc" -ne 0 ]; then
	FAILURES+=("G7-legit-version-skip-green: expected PASS — the skipped-to v3 row landed with the change and stale history is legal; got rc=$rc: $(printf '%s' "$out" | head -3)")
else
	for a in distilleries flavorLexicon originOptions; do
		printf '%s' "$out" | grep -F -- "$a" | grep -qF -- "sha=match" \
			|| FAILURES+=("G7 $a: counters do not evidence the declared v3 row matched (positive observable)")
	done
	printf '%s' "$out" | grep -qF -- "artifacts checked = 3" \
		|| FAILURES+=("G7 PASS line must evidence all three artifacts checked")
	stale="$(node -e 'const fs=require("fs");const b=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));let n=0;for(const k of ["distilleries","flavorLexicon","originOptions"]){if(b[k]&&b[k]["1"]&&b[k]["2"])n+=1}console.log(n)' "$FIX/legit-version-skip/apps/mobile/src/assets/data/taxonomy-baseline.json")"
	[ "$stale" = "3" ] || FAILURES+=("G7 fixture vacuity: stale v1+v2 history rows present for $stale/3 artifacts — the green must be earned over a history-carrying baseline, not a degenerate one")
fi

summarize "check-taxonomy-version gate (D-25-6; G1–G7)"
