#!/usr/bin/env bash
# ATDD — Story 2.6 AC1 Then (B family: D-26-1 development evidence + ARM release qualification;
# original test design §B plus the approved 2026-09-02 blocker repair).
#
# GATE CONTRACT (pinned for DEV, design §B — names/paths DEV-final within these semantics;
# re-anchor in ONE place with a recorded deviation, house pattern):
#   check-cold-start-budget <root>             development evidence integrity
#   check-cold-start-budget --release <root>   representative ARM release qualification
#     baseline fixture:  docs/performance-baseline.json
#       shaped { "<target>": { "recorded-ms": <number>, "date": "<ISO-8601>", "build-ref": "<non-empty>" } }
#     measurement records (machine-produced ms counters from the extended cold-start timing arm;
#     D-26-1: NEVER console-text guessed):  docs/cold-start-measurements.json
#       shaped { "<target>": { "measured-ms": <number>, "date": "<ISO-8601>", "build-ref": "<non-empty>" } }
#     (both paths proposed BESIDE the docs §Performance budgets section per D-26-1; arms anchor on
#      BEHAVIOR over these pinned proposed paths — a moved path = same-pass re-anchor here, recorded)
#   budget = 2000 ms with STRICT less-than semantics (NFR-11 "< 2 s": exactly 2000 is RED).
#     release-qualified record ≥ budget    ⇒ non-zero exit + VIOLATION naming target + measured + budget
#     complete diagnostic pair             ⇒ development PASS with PENDING ARM QUALIFICATION; release RED
#     record present, baseline row ABSENT  ⇒ NON-ZERO exit NAMING THE VACUITY (never green; no-false-green #2)
#     empty/missing baseline fixture       ⇒ NON-ZERO exit NAMING THE VACUITY
#   check-cold-start-budget --selftest — strict drift, diagnostic-pending, diagnostic-release-red,
#     and qualified-ARM-green halves must all hold (anti-rot for the rot guard).
#   CI: named EXPLICITLY in ci.yml's gates job (B6; 2.1/2.2 wiring lesson) + auto-picked locally by
#     check-all.sh's gate glob. Baseline UPDATE PROCEDURE documented in docs §Performance budgets: a
#     story changing cold-start behavior commits the new record AND re-records the baseline row IN THE
#     SAME CHANGE (B3 proves the gate accepts exactly this shape).
#   Fixture trees under scripts/tests/fixtures/check-cold-start-budget/ mirror the repo layout so ONE
#   contract serves real invocation and fixtures: {legal, regression, boundary-exact-2000, vacuous-empty,
#   selftest-pair} (step 4) + {corpus-missing, corpus-empty-both, unparseable-json, row-malformed,
#   multi-mixed, multi-mixed-reordered} (step 6a additions — one tree per detection branch the baseline
#   arms did not exercise; B7–B10 below) — all FIXT-class fictional values (loop §4).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || { echo "FAIL [cold-start budget gate]: workflow definition locations are ambiguous" >&2; exit 1; }

GATE_SH="$REPO_ROOT/scripts/gates/check-cold-start-budget.sh"
GATE_MJS="$REPO_ROOT/scripts/gates/lib/check-cold-start-budget.mjs"
FIX="$REPO_ROOT/scripts/tests/fixtures/check-cold-start-budget"
E2E_SCRIPT="scripts/e2e/run-shell-cold-start-arms.sh"

# ── B1–B4: the harness itself. STEP-4 NAMED RED (no-false-green #1): until DEV authors it in step 5,
# every behavioral arm fails loudly naming the absent gate — a skip would be a test defect. Deliberately
# NOT routed through expect.sh's gate-missing skip path, and NO early exit: the needle arms below
# (B5/B6/X4a) run unconditionally so one lane run reports the family's FULL census.
if [ ! -e "$GATE_SH" ] && [ ! -e "$GATE_MJS" ]; then
	for arm in \
		"B1-baseline-fixture-shape (legal tree parses, ≥1 well-formed row; vacuous-empty tree fails LOUDLY naming the vacuity — never green)" \
		"B2-planted-regression-red (record 2400 ms ⇒ VIOLATION names target + measured + budget; boundary-exact-2000 REDs under strict less-than)" \
		"B3-legit-update-green (sub-budget record + new baseline row in the same change ⇒ exit 0 with counters)" \
		"B4-antirot-selftest (--selftest: planted drift MUST bite AND legal pair passes; exit 0 only if both hold)"
	do
		echo "FAIL [$arm]: NAMED RED — scripts/gates/check-cold-start-budget.{sh,mjs} ABSENT (\"check-cold-start-budget not found — D-26-1 lands step 5\"); this arm fails loudly per no-false-green #1 and turns green only when DEV authors the harness to the pinned contract above" >&2
	done
else
	if [ -x "$GATE_SH" ]; then GATE="$GATE_SH"; RUNNER="bash"
	else GATE="$GATE_MJS"; RUNNER="node"; fi

	run_gate() { out="$("$RUNNER" "$GATE" "$@" 2>&1)"; rc=$?; }
	TMP_FIX="$(mktemp -d)"
	cleanup_fixture_root() {
		local status=$?
		rm -rf -- "$TMP_FIX" || { echo 'FAIL [startup-fixture-cleanup]' >&2; status=1; }
		[ ! -e "$TMP_FIX" ] || { echo 'FAIL [startup-fixture-cleanup]: root remains' >&2; status=1; }
		exit "$status"
	}
	trap cleanup_fixture_root EXIT
	trap 'exit 130' INT
	trap 'exit 143' TERM
	make_mutation() { # <name> <source-fixture> <mutation>
		local name="$1" source="$2" mutation="$3"
		cp -R "$FIX/$source" "$TMP_FIX/$name"
		node - "$TMP_FIX/$name/docs" "$mutation" <<'EOF'
const fs = require("node:fs");
const path = require("node:path");
const dir = process.argv[2];
const mutation = process.argv[3];
for (const [file, msField] of [["performance-baseline.json", "recorded-ms"], ["cold-start-measurements.json", "measured-ms"]]) {
  const filePath = path.join(dir, file);
  const value = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const row = value.cold_start_to_interactive;
  if (mutation === "calendar") row.date = "2026-02-30";
  if (mutation === "zero") row[msField] = 0;
  if (mutation === "fraction") row[msField] = 1480.5;
  if (mutation === "whitespace") row["build-ref"] = ` ${row["build-ref"]}`;
  if (mutation === "unknown-abi") row.target.abi = "mips";
  if (mutation === "capture-sha") row["capture-sha256"] = "c".repeat(64);
  if (mutation === "duplicate") {
    const encoded = JSON.stringify(row, null, 2);
    fs.writeFileSync(filePath, `{\n  "cold_start_to_interactive": ${encoded},\n  "cold_start_to_interactive": ${encoded}\n}\n`);
  } else {
    fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
  }
}
if (mutation === "unapproved") fs.writeFileSync(path.join(dir, "performance-targets.json"), "{}\n");
EOF
	}
	violation_names_all_three() { # <target> <measured> <label>: all three tokens on ONE VIOLATION line
		local target="$1" measured="$2" label="$3"
		if [ "$rc" -eq 0 ]; then FAILURES+=("$label: expected FAIL but gate PASSED"); return; fi
		printf '%s' "$out" | grep -F -- "VIOLATION" | grep -F -- "$target" | grep -qF -- "$measured" \
			|| FAILURES+=("$label: failure output does not name target '$target' + measured '$measured' together on a VIOLATION line (the AC's 'fails loudly' names all three fields)")
		printf '%s' "$out" | grep -F -- "VIOLATION" | grep -F -- "$target" | grep -qF -- "2000" \
			|| FAILURES+=("$label: VIOLATION line does not name the budget (2000 ms) alongside target + measured")
	}

	# B1 — baseline fixture shape + vacuity half. legal tree: parses, well-formed rows ⇒ PASS with counters.
	run_gate "$FIX/legal"
	if [ "$rc" -ne 0 ]; then
		FAILURES+=("B1-baseline-fixture-shape (legal): expected PASS over a well-formed baseline, got rc=$rc: $(printf '%s' "$out" | head -3)")
	else
		printf '%s' "$out" | grep -qiE -- "target[s]? checked|checked = [0-9]+" \
			|| FAILURES+=("B1 (legal): PASS output carries no target counter — vacuity not visible (no-false-green #2: every arm prints what it scanned)")
	fi
	run_gate "$FIX/vacuous-empty"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B1-vacuity-named-red: expected FAIL on the EMPTY baseline with a committed record, gate PASSED — vacuity silently swallowed (no-false-green #2 broken)")
	else
		printf '%s' "$out" | grep -qiE -- "vacuit|baseline row absent|no baseline" \
			|| FAILURES+=("B1-vacuity-named-red: failure output does not NAME the vacuity (missing baseline row) — a bare non-zero exit is not 'loudly'")
	fi

	# B2 — planted regression MUST bite, naming target + measured + budget; boundary exact-2000 REDs.
	run_gate "$FIX/regression"
	violation_names_all_three "cold_start_to_interactive" "2400" "B2-planted-regression-red (2400 ms record)"
	run_gate "$FIX/boundary-exact-2000"
	violation_names_all_three "cold_start_to_interactive" "2000" "B2-boundary-strict-less-than (exactly 2000 is RED — NFR-11 '< 2 s')"

	# B3 — legit baseline-update green: sub-budget record + its row in the SAME change passes with counters.
	run_gate "$FIX/legal"
	if [ "$rc" -ne 0 ]; then
		FAILURES+=("B3-legit-update-green: expected PASS (sub-budget record + re-recorded row), got rc=$rc: $(printf '%s' "$out" | head -3)")
	else
		printf '%s' "$out" | grep -qF -- "cold_start_to_interactive" \
			|| FAILURES+=("B3-legit-update-green: counters do not evidence the target was checked (non-vacuity canon)")
	fi

	# B4 — anti-rot selftest (the rot guard for the rot guard, D-25-6 precedent).
	run_gate "--selftest"
	if [ "$rc" -ne 0 ]; then
		FAILURES+=("B4-antirot-selftest: --selftest rc=$rc — its planted-drift pair did not bite or its legal pair failed (the gate's comparison logic is rotting)")
	else
		printf '%s' "$out" | grep -qiE -- "selftest|drift" \
			|| FAILURES+=("B4-antirot-selftest: output does not evidence the selftest ran (drift detected + legal passed both claimed)")
		printf '%s' "$out" | grep -qF -- "diagnostic pending" \
			|| FAILURES+=("B4-antirot-selftest: output does not prove complete diagnostic evidence remains pending rather than budget-qualified")
		printf '%s' "$out" | grep -qF -- "release rejects non-qualified evidence" \
			|| FAILURES+=("B4-antirot-selftest: output does not prove release rejects the diagnostic evidence class")
	fi
	# ── B7–B10 (step 6a pure additions; registered in the ATDD checklist + automation-expansion artifact).
	# Each tree pins a detection branch no baseline arm exercised; each arm asserts rc expectation + its own
	# token set over a proven-present fixture state (§I canon a/b), and where partial-corpus semantics apply,
	# the counter line proving the well-formed remainder was still checked. Staged-neutralization evidence:
	# the automation-expansion probe ledger (emptiness-disable ⇒ these arms bite; per-branch rots re-proven).

	for T in corpus-missing corpus-empty-both unparseable-json row-malformed multi-mixed multi-mixed-reordered baseline-only \
		diagnostic-x86 diagnostic-x86-sub-budget qualified-arm qualified-arm-boundary \
		classified-pair-mismatch classified-malformed-metadata classified-invalid-date qualified-unsupported-abi \
		qualified-arm-wrong-target; do
		[ -d "$FIX/$T" ] || FAILURES+=("B-fixture-presence: fixture tree $T missing — its arm cannot run (named precondition, §I canon a)")
	done
	for f in corpus-missing/docs/performance-baseline.json corpus-missing/docs/cold-start-measurements.json \
		corpus-empty-both/docs/performance-baseline.json baseline-only/docs/performance-baseline.json \
		unparseable-json/docs/performance-baseline.json \
		unparseable-json/docs/cold-start-measurements.json row-malformed/docs/performance-baseline.json \
		row-malformed/docs/cold-start-measurements.json multi-mixed/docs/performance-baseline.json \
		multi-mixed/docs/cold-start-measurements.json; do
		[ -e "$FIX/$f" ] || FAILURES+=("B-fixture-presence: $f missing from the fixture trees (named precondition)")
	done

	# B7-vacuity-corpus: absent/empty fixture files ⇒ the MISSING branch names loudly; parseable-but-empty
	# corpus objects ⇒ the UNPROVEN (pre-first-capture) branch names loudly. Neither may pass green.
	run_gate "$FIX/corpus-missing"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B7-vacuity-corpus (missing/empty files): expected FAIL, gate PASSED — the MISSING detection branch is dead (vacuous green)")
	else
		printf '%s' "$out" | grep -qiE -- 'MISSING|unusable' \
			|| FAILURES+=("B7-vacuity-corpus (missing/empty files): failure does not NAME the missing/empty fixture state")
	fi
	run_gate "$FIX/corpus-empty-both"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B7b-vacuity-corpus (parseable empty objects): expected FAIL, gate PASSED — the UNPROVEN corpus branch is dead (vacuous green)")
	else
		printf '%s' "$out" | grep -qiE -- 'UNPROVEN|no recorded baseline' \
			|| FAILURES+=("B7b-vacuity-corpus: failure does not NAME the unproven-corpus state (the pre-first-capture wording)")
	fi

	# B8-row-malformed: a malformed baseline row is NAMED with its defect; the well-formed sibling in the SAME
	# corpus is still checked (partial-corpus semantics — one bad row must not swallow or pass silently).
	run_gate "$FIX/row-malformed"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B8-row-malformed: expected FAIL over a malformed baseline row, gate PASSED — row-shape validation is dead")
	else
		printf '%s' "$out" | grep -qiE -- 'malformed|must be a non-negative number' \
			|| FAILURES+=("B8-row-malformed: failure does not NAME the malformed row's defect")
		printf '%s' "$out" | grep -qF -- "targets checked = 1" \
			|| FAILURES+=("B8-row-malformed: counters do not show the well-formed sibling was still checked (partial corpus)")
	fi

	# B9-unparseable-json: broken JSON bytes in the baseline ⇒ NAMED unusable red (readJson's parse-error branch).
	run_gate "$FIX/unparseable-json"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B9-unparseable-json: expected FAIL over unparseable baseline bytes, gate PASSED — the parse-error branch is dead")
	else
		printf '%s' "$out" | grep -qiE -- 'unparseab|not a JSON object' \
			|| FAILURES+=("B9-unparseable-json: failure does not NAME the unparseable state")
	fi

	# B10-order-invariance + no-early-exit: the mixed multi-target tree (A clean, B over-budget) in BOTH key
	# orders ⇒ identical verdicts. A comparison that bails at the first violation or depends on row order would
	# desync the two trees; targets checked = 2 in both runs pins that neither happens.
	run_gate "$FIX/multi-mixed"
	violation_names_all_three "fixt_a_over_budget" "2300" "B10-multi-mixed (original key order; violator sorts FIRST — an early exit after its violation skips the clean sibling, which targets-checked exposes)"
	printf '%s' "$out" | grep -qF -- "targets checked = 2" \
		|| FAILURES+=("B10 (orig): counters do not show BOTH targets were checked (early exit?)")
	v1="$(printf '%s' "$out" | grep -F -- 'VIOLATION:' | sort)"
	run_gate "$FIX/multi-mixed-reordered"
	violation_names_all_three "fixt_a_over_budget" "2300" "B10-multi-mixed (reordered key order; identical verdict required)"
	printf '%s' "$out" | grep -qF -- "targets checked = 2" \
		|| FAILURES+=("B10 (reordered): counters do not show BOTH targets were checked")
	v2="$(printf '%s' "$out" | grep -F -- 'VIOLATION:' | sort)"
	[ "$v1" = "$v2" ] && [ -n "$v1" ] \
		|| FAILURES+=("B10: the VIOLATION set is empty or differs between key orders — order-dependent comparison or early exit (rot for multi-target corpora)")

	# B11-baseline-only (step 5 RE-ENTRY #2 · D-26a-20 · fix of F-7-1): baseline rows exist but the committed
	# records file is ABSENT ⇒ the MIRROR vacuity names loudly — a recorded value with zero machine-produced
	# record behind it is never green (no-false-green #2; re-record procedure commits BOTH in one change).
	run_gate "$FIX/baseline-only"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B11-baseline-only: expected FAIL over baseline rows with ZERO committed records, gate PASSED — the mirror vacuity branch is dead (vacuous green; F-7-1)")
	else
		printf '%s' "$out" | grep -qiE -- 'evidence absent|re-record procedure commits BOTH' \
			|| FAILURES+=("B11-baseline-only: failure does not NAME the baseline-without-records vacuity state")
	fi

	# B12 — the retained 5191 ms x86_64 capture is complete diagnostic evidence: normal development
	# verification is non-vacuous and green, but its output must name the pending ARM qualification and
	# explicitly avoid a budget-compliance claim. The same bytes are release-red.
	run_gate "$FIX/diagnostic-x86"
	if [ "$rc" -ne 0 ]; then
		FAILURES+=("B12-diagnostic-development: expected PASS-with-pending over the complete 5191 ms x86_64 pair, got rc=$rc: $(printf '%s' "$out" | head -3)")
	else
		printf '%s' "$out" | grep -qF -- 'PENDING ARM QUALIFICATION' \
			|| FAILURES+=("B12-diagnostic-development: output does not name PENDING ARM QUALIFICATION")
		printf '%s' "$out" | grep -qF -- 'budget compliance NOT CLAIMED' \
			|| FAILURES+=("B12-diagnostic-development: output omits the no-compliance-claim guard")
		printf '%s' "$out" | grep -qF -- '5191' \
			|| FAILURES+=("B12-diagnostic-development: output does not identify the retained timing")
		printf '%s' "$out" | grep -qF -- 'x86_64' \
			|| FAILURES+=("B12-diagnostic-development: output does not identify the retained ABI")
		printf '%s' "$out" | grep -qF -- 'COLD_START_INTEGRITY=pass' \
			|| FAILURES+=("B12-diagnostic-development: output omits the machine-readable integrity status")
		printf '%s' "$out" | grep -qF -- 'COLD_START_RELEASE_QUALIFICATION=pending' \
			|| FAILURES+=("B12-diagnostic-development: output omits the machine-readable pending status")
	fi
	run_gate --release "$FIX/diagnostic-x86"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B12-diagnostic-release: x86_64 diagnostic evidence incorrectly qualified release")
	else
		printf '%s' "$out" | grep -qiE -- 'release qualification|representative ARM|diagnostic|x86_64' \
			|| FAILURES+=("B12-diagnostic-release: failure does not name why diagnostic x86_64 evidence cannot qualify")
	fi

	# B13 — a fast x86_64 timing is still not representative; speed never launders the evidence class.
	run_gate --release "$FIX/diagnostic-x86-sub-budget"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B13-fast-x86-release: sub-budget x86_64 evidence incorrectly qualified release")
	else
		printf '%s' "$out" | grep -qiE -- 'release qualification|representative ARM|diagnostic|x86_64' \
			|| FAILURES+=("B13-fast-x86-release: failure does not name non-representative evidence")
	fi

	# B14 — preserve metadata/structural checks; Displayed is not an interactive endpoint.
	run_gate "$FIX/qualified-arm"
	[ "$rc" -eq 0 ] || FAILURES+=("B14-qualified-arm-development: expected PASS, got rc=$rc: $(printf '%s' "$out" | head -3)")
	for detail in 'release-qualified' 'arm64-v8a' '1480' 'FIXT-mid-range-arm' 'FIXT-QUALIFIED-ARM'; do
		printf '%s' "$out" | grep -qF -- "$detail" \
			|| FAILURES+=("B14-qualified-arm-development: output does not identify '$detail'")
	done
	printf '%s' "$out" | grep -qF 'COLD_START_RELEASE_QUALIFICATION=qualified' \
		&& FAILURES+=("G10-development-must-not-promote: Displayed metadata claimed interactive qualification")
	run_gate --release "$FIX/qualified-arm"
	[ "$rc" -eq 1 ] || FAILURES+=("G10-first-display-not-interactive: expected rc=1, received $rc")
	printf '%s' "$out" | grep -qF -- 'first-display-not-interactive' \
		|| FAILURES+=("G10-first-display-not-interactive: missing named semantic refusal")
	printf '%s' "$out" | grep -qF -- 'COLD_START_RELEASE_QUALIFICATION=fail' \
		|| FAILURES+=("G10-first-display-not-interactive: missing machine refusal")
	run_gate --release "$FIX/qualified-arm-boundary"
	violation_names_all_three "cold_start_to_interactive" "2000" "B14-qualified-arm-boundary (exactly 2000 remains RED)"

	# B15 — classified baseline/record pairs are one evidence event: provenance and metadata must match.
	run_gate "$FIX/classified-pair-mismatch"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B15-classified-pair-mismatch: mismatched build-ref pair incorrectly passed")
	else
		printf '%s' "$out" | grep -qiE -- 'pair mismatch|build-ref' \
			|| FAILURES+=("B15-classified-pair-mismatch: failure does not name the mismatched build-ref")
	fi
	run_gate "$FIX/classified-malformed-metadata"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B15-classified-malformed-metadata: missing target.representative incorrectly passed")
	else
		printf '%s' "$out" | grep -qF -- 'target.representative' \
			|| FAILURES+=("B15-classified-malformed-metadata: failure does not name target.representative")
	fi
	run_gate "$FIX/classified-invalid-date"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B15-classified-invalid-date: invalid date incorrectly passed")
	else
		printf '%s' "$out" | grep -qiE -- 'date=.*ISO 8601|date.*malformed' \
			|| FAILURES+=("B15-classified-invalid-date: failure does not name the invalid ISO date")
	fi

	# B16 — explicit release-qualified status cannot override an unsupported ABI declaration.
	run_gate --release "$FIX/qualified-unsupported-abi"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B16-unsupported-abi: x86_64 row marked release-qualified incorrectly passed")
	else
		printf '%s' "$out" | grep -qiE -- 'unsupported ABI|representative ARM|x86_64' \
			|| FAILURES+=("B16-unsupported-abi: failure does not name the unsupported ABI")
	fi

	# B17 — an unrelated qualified row cannot substitute for the required cold-start target.
	run_gate --release "$FIX/qualified-arm-wrong-target"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B17-required-target: unrelated qualified evidence incorrectly satisfied cold-start release qualification")
	else
		printf '%s' "$out" | grep -qiE -- "required target.*cold_start_to_interactive|cold_start_to_interactive.*absent" \
			|| FAILURES+=("B17-required-target: failure does not name the absent cold_start_to_interactive target")
	fi
	run_gate "$FIX/qualified-arm-wrong-target"
	[ "$rc" -ne 0 ] || FAILURES+=("B17-required-target-development: unrelated evidence incorrectly satisfied development integrity")

	# B18–B23 — reject normalized calendar dates, non-counter timings, whitespace metadata,
	# unknown Android ABIs, duplicate target keys, and self-declared/unapproved release targets.
	for case in calendar zero fraction whitespace unknown-abi duplicate; do
		make_mutation "$case" diagnostic-x86 "$case"
		run_gate "$TMP_FIX/$case"
		if [ "$rc" -eq 0 ]; then
			FAILURES+=("B18-validation-$case: malformed evidence incorrectly passed")
		else
			printf '%s' "$out" | grep -qiE -- 'ISO 8601|positive integer|whitespace|unsupported Android ABI|duplicate' \
				|| FAILURES+=("B18-validation-$case: failure does not name the malformed field")
		fi
	done
	make_mutation unapproved qualified-arm unapproved
	run_gate --release "$TMP_FIX/unapproved"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B23-unapproved-target: self-declared representative target incorrectly qualified release")
	else
		printf '%s' "$out" | grep -qiE -- 'approved target registry|absent from the approved target' \
			|| FAILURES+=("B23-unapproved-target: failure does not name the missing target approval")
	fi
	make_mutation bad-capture qualified-arm capture-sha
	run_gate "$TMP_FIX/bad-capture"
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("B24-capture-integrity: release-qualified evidence with a mismatched capture digest incorrectly passed")
	else
		printf '%s' "$out" | grep -qiE -- 'CAPTURE:.*SHA-256 does not match' \
			|| FAILURES+=("B24-capture-integrity: failure does not name the capture digest mismatch")
	fi

fi

# ── B5 — instrument contract over run-shell-cold-start-arms.sh bytes (repo-text needle lane).
# RED at baseline for the timing-contract half; P1–P4 fail-closed lines = GREEN guards (honestly
# classified: their value is proving 2.4's inherited discipline SURVIVES Task 3's knob edit).

grep -q . "$REPO_ROOT/$E2E_SCRIPT" || FAILURES+=("B5 haystack guard: $E2E_SCRIPT absent or empty — the instrument-contract arm cannot run (fail loudly naming the precondition)")
if grep -q . "$REPO_ROOT/$E2E_SCRIPT"; then
	# RED half: the extended timing arm's MACHINE-PRODUCED ms counters are absent from the script bytes.
	# Pinned emission idiom (re-anchored at step 6a — D-26a-10): the MACHINE-PRODUCED counter line is an
	# echo of 'COLD_START_TO_INTERACTIVE_MS=<ms>' into the capture artifact. The bare token also occurs in header
	# comments, so the probe binds to the emission form — a comment-only mention must NOT satisfy it (§I canon (b)).
	# console-text guessing = contract violation (D-26-1).
	if ! grep -qF -- 'echo "COLD_START_TO_INTERACTIVE_MS=' "$REPO_ROOT/$E2E_SCRIPT"; then
		FAILURES+=("B5-instrument-contract: NAMED RED — the machine-produced counter EMISSION (an echo of COLD_START_TO_INTERACTIVE_MS=<ms> into the capture artifact) is ABSENT from $E2E_SCRIPT bytes; comment mentions alone no longer satisfy this pin (D-26a-10 re-anchor). The extended cold-start timing arm lands Task 2 with the gate; D-26-1: never console-text guessed")
	fi
	# RED half (design B5 clause, completed at step 4): the C-2 bounded remediation's adb-budget env knob
	# replaces L113's hard-coded `timeout 30` in Task 3 with the default PRESERVED. Pinned proposed name
	# follows the script's house-knob pattern beside $SHELL_COLD_OPEN_ADB_SOCKET (DEV-final; re-anchor +
	# record if it differs). At baseline the knob is ABSENT ⇒ NAMED red; 'default preserved' (= 30) is a
	# contract note verified at Task-3 close evidence, not a text arm.
	if ! grep -qF -- 'SHELL_COLD_OPEN_ADB_BUDGET' "$REPO_ROOT/$E2E_SCRIPT"; then
		FAILURES+=("B5-instrument-contract: NAMED RED — adb-budget env knob 'SHELL_COLD_OPEN_ADB_BUDGET' ABSENT from $E2E_SCRIPT (Task 3 replaces the hard-coded per-call 'timeout 30' with a knob defaulting to 30 — default preserved; design B5 + spec Task 3)")
	fi
	# GREEN-guard halves: P1–P4 fail-closed discipline byte-preserved through Tasks 2/3's edits (unique needles),
	# incl. the timing arm's per-run maestro timeout knob (design B5 "per-run timeout NAMED red on wedge" — its
	# repo-text witness; the wedge-red behavior itself rides the §A close-chain capture, never a repo arm).
	for needle in \
		'echo "PRECONDITION-MISSING: $OWNERSHIP_ERROR; refusing device mutation"' \
		"PRECONDITION-MISSING: dev build artifact absent" \
		"PRECONDITION-MISSING: scheme deep-link unresolved" \
		"satisfied by provisioning, not probed" \
		"SHELL_COLD_OPEN_MAESTRO_TIMEOUT"; do
		grep -qF -- "$needle" "$REPO_ROOT/$E2E_SCRIPT" \
			|| FAILURES+=("B5 P-discipline byte-preservation (GREEN guard): $E2E_SCRIPT no longer carries '$needle' — 2.4's inherited fail-closed discipline was altered (drift, named)")
	done
fi

# ── B6 — ci.yml wiring: the budget harness named EXPLICITLY in the gates job (2.1/2.2 lesson).
CI_YML="$REPO_ROOT/$WORKFLOW_DIR/ci.yml"
grep -q . "$CI_YML" || FAILURES+=("B6 haystack guard: ci.yml absent or empty")
if grep -q . "$CI_YML"; then
	grep -qF -- "check-skeleton-shape" "$CI_YML" \
		|| FAILURES+=("B6 haystack guard: Hygiene gates loop absent from ci.yml — the file is not in its expected shape (precondition, named)")
	if ! grep -qF -- 'check-cold-start-budget' "$CI_YML"; then
		FAILURES+=("B6-ci-wiring: NAMED RED — ci.yml's gates job does NOT name 'check-cold-start-budget' explicitly (D-26-1 + the 2.1/2.2 wiring lesson; lands Task 2). The local auto-pick by check-all.sh's glob is verified BY EXECUTION at close (GREEN guard once the harness lands)")
	fi
fi

# ── X4a — docs §Performance budgets rows land with the gate wave (design Coverage Plan X4, budget half).
grep -q . "$REPO_ROOT/docs/ci-cd.md" || FAILURES+=("X4a haystack guard: docs/ci-cd.md absent or empty")
if grep -q . "$REPO_ROOT/docs/ci-cd.md"; then
	if ! grep -qF -- "## Performance budgets" "$REPO_ROOT/docs/ci-cd.md"; then
		FAILURES+=("X4a-docs-rows: NAMED RED — docs/ci-cd.md lacks the '## Performance budgets' section (budget statement + baseline table + re-record procedure per §B; lands Task 2)")
	fi
	if ! grep -qF -- "2000 ms" "$REPO_ROOT/docs/ci-cd.md"; then
		FAILURES+=("X4a-docs-rows: NAMED RED — the documented budget statement does not carry '2000 ms' (the strict-less-than pin must be visible in the docs)")
	fi
fi

# Story 8.4: favorable scalar/metadata are deliberately insufficient endpoint proof.
node --input-type=module - "$REPO_ROOT" <<'STORY84_STARTUP' || FAILURES+=("Story 8.4 startup acceptance RED")
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { test, after } from 'node:test';
import { pathToFileURL } from 'node:url';
const root = process.argv[2];
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'story84-startup-'));
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  fs.rmSync(scratch, { recursive:true, force:true });
  assert.equal(fs.existsSync(scratch), false, 'startup-fixture-cleanup');
  cleaned = true;
}
after(cleanup);
for (const [signal, code] of [['SIGINT',130], ['SIGTERM',143]]) process.once(signal, () => {
  try { cleanup(); } catch { console.error('FAIL [startup-fixture-cleanup]'); process.exit(1); }
  process.exit(code);
});
function run(ms, mutate = () => {}) {
  const dir = path.join(scratch, String(fs.readdirSync(scratch).length));
  fs.cpSync(path.join(root, 'scripts/tests/fixtures/check-cold-start-budget/qualified-arm'), dir, { recursive:true });
  const read = name => JSON.parse(fs.readFileSync(path.join(dir, 'docs', name), 'utf8'));
  const records = read('cold-start-measurements.json'), baseline = read('performance-baseline.json');
  const row = records.cold_start_to_interactive;
  row['measured-ms'] = ms;
  const capturePath = path.join(dir, row['capture-file']);
  const capture = fs.readFileSync(capturePath, 'utf8').replace('COLD_START_TO_INTERACTIVE_MS=1480', `COLD_START_TO_INTERACTIVE_MS=${ms}`);
  fs.writeFileSync(capturePath, capture);
  row['capture-sha256'] = createHash('sha256').update(capture).digest('hex');
  mutate(row);
  baseline.cold_start_to_interactive = { ...row, 'recorded-ms':ms };
  delete baseline.cold_start_to_interactive['measured-ms'];
  fs.writeFileSync(path.join(dir, 'docs/cold-start-measurements.json'), JSON.stringify(records));
  fs.writeFileSync(path.join(dir, 'docs/performance-baseline.json'), JSON.stringify(baseline));
  const result = spawnSync('bash', [path.join(root, 'scripts/gates/check-cold-start-budget.sh'), '--release', dir], { encoding:'utf8', timeout:10000 });
  assert.equal(result.error, undefined, 'startup CLI completed');
  assert.equal(result.signal, null, 'startup CLI not interrupted');
  return { status:result.status, text:result.stdout + result.stderr };
}
test('developer direct evaluate refuses favorable Displayed-only release without CLI', async () => {
  const {evaluate} = await import(pathToFileURL(path.join(root,'scripts/gates/lib/check-cold-start-budget.mjs')));
  const fixture = path.join(root,'scripts/tests/fixtures/check-cold-start-budget/qualified-arm/docs');
  const read = name => JSON.parse(fs.readFileSync(path.join(fixture,name),'utf8'));
  const verdict = evaluate(read('performance-baseline.json'),read('cold-start-measurements.json'),
    {release:true,approvedTargets:read('performance-targets.json')});
  assert.equal(verdict.pass,false);
  assert.ok(verdict.violations.some(v=>v.includes('first-display-not-interactive')));
});
for (const [name, ms, mutate] of [
  ['G10 Displayed approved ARM 1480',1480,()=>{}],
  ['G10 Displayed approved ARM 1999',1999,()=>{}],
  ['G10 marker-only renamed endpoint',1999,r=>{ r['interactive-endpoint']='fully-interactive'; }],
]) test(name, () => {
  const result = run(ms, mutate);
  assert.equal(result.status, 1, 'first-display-not-interactive: expected semantic refusal');
  assert.match(result.text, /first-display-not-interactive/);
  assert.match(result.text, /^COLD_START_RELEASE_QUALIFICATION=fail$/m);
  assert.doesNotMatch(result.text, /RELEASE QUALIFIED|COLD_START_RELEASE_QUALIFICATION=qualified/);
});
for (const ms of [2000,2001]) test(`G05 strict startup boundary ${ms}`, () => {
  const result = run(ms);
  assert.equal(result.status, 1);
  assert.match(result.text, new RegExp(`VIOLATION:.*measured-ms=${ms}.*budget-ms=2000`));
});
test('G10 unsupported purported interactive source refuses', () => {
  const result = run(1999, r=>{ r['measurement-source']='fully-interactive-marker'; });
  assert.equal(result.status, 1);
  assert.match(result.text, /measurement-source|unsupported-interactive-semantics/);
  assert.doesNotMatch(result.text, /COLD_START_RELEASE_QUALIFICATION=qualified/);
});
test('G10 future genuine endpoint admission remains pending HOST', () => {
  const result = run(1999, r=>{ r['measurement-source']='reported-fully-drawn'; });
  assert.equal(result.status, 1);
  assert.match(result.text, /measurement-source|unsupported-interactive-semantics/);
});
STORY84_STARTUP

if [ -n "${TMP_FIX:-}" ]; then
	node "$REPO_ROOT/scripts/tests/lib/build25-arm-fixtures.mjs" startup "$TMP_FIX" \
		|| FAILURES+=("Build 25 ARM startup acceptance RED")
else
	FAILURES+=("Build 25 ARM startup gate and fallback are absent")
fi

summarize "cold-start budget gate (D-26-1; B1–B6 + X4a)"
