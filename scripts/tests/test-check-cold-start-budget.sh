#!/usr/bin/env bash
# ATDD — Story 2.6 AC1 Then (B family: the D-26-1 PR-gated STATIC cold-start budget gate;
# test-design-story-2-6.md §B + Coverage Plan B1–B6). The interleave contract's "budget-gate tests":
# every arm here EXISTS and FAILS on its NAMED baseline red BEFORE the harness is built.
#
# GATE CONTRACT (pinned for DEV, design §B — names/paths DEV-final within these semantics;
# re-anchor in ONE place with a recorded deviation, house pattern):
#   check-cold-start-budget <root>   (bash wrapper + lib under scripts/gates/, D-25-6 shape)
#     baseline fixture:  docs/performance-baseline.json
#       shaped { "<target>": { "recorded-ms": <number>, "date": "<ISO-8601>", "build-ref": "<non-empty>" } }
#     measurement records (machine-produced ms counters from the extended cold-start timing arm;
#     D-26-1: NEVER console-text guessed):  docs/cold-start-measurements.json
#       shaped { "<target>": { "measured-ms": <number>, "date": "<ISO-8601>", "build-ref": "<non-empty>" } }
#     (both paths proposed BESIDE the docs §Performance budgets section per D-26-1; arms anchor on
#      BEHAVIOR over these pinned proposed paths — a moved path = same-pass re-anchor here, recorded)
#   budget = 2000 ms with STRICT less-than semantics (NFR-11 "< 2 s": exactly 2000 is RED).
#     committed record ≥ budget            ⇒ non-zero exit + VIOLATION line naming target + measured-ms + budget-ms (+ build-ref/date context)
#     record present, baseline row ABSENT  ⇒ NON-ZERO exit NAMING THE VACUITY (never green; no-false-green #2)
#     empty/missing baseline fixture       ⇒ NON-ZERO exit NAMING THE VACUITY
#   check-cold-start-budget --selftest — the gate's OWN planted-drift pair + legal pair (internal, or
#     reading fixtures/check-cold-start-budget/selftest-pair — DEV-final; BOTH halves must hold):
#     drift MUST bite AND legal MUST pass; exit 0 only if both (anti-rot for the rot guard, D-25-6).
#   CI: named EXPLICITLY in ci.yml's gates job (B6; 2.1/2.2 wiring lesson) + auto-picked locally by
#     check-all.sh's gate glob. Baseline UPDATE PROCEDURE documented in docs §Performance budgets: a
#     story changing cold-start behavior commits the new record AND re-records the baseline row IN THE
#     SAME CHANGE (B3 proves the gate accepts exactly this shape).
#   Fixture trees under scripts/tests/fixtures/check-cold-start-budget/ mirror the repo layout so ONE
#   contract serves real invocation and fixtures: {legal, regression, boundary-exact-2000, vacuous-empty,
#   selftest-pair} — all FIXT-class fictional values (loop §4).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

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
		printf '%s' "$out" | grep -qiF -- "vacuit\|baseline row absent\|no baseline" \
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
		printf '%s' "$out" | grep -qiF -- "selftest\|drift" \
			|| FAILURES+=("B4-antirot-selftest: output does not evidence the selftest ran (drift detected + legal passed both claimed)")
	fi
fi

# ── B5 — instrument contract over run-shell-cold-start-arms.sh bytes (repo-text needle lane).
# RED at baseline for the timing-contract half; P1–P4 fail-closed lines = GREEN guards (honestly
# classified: their value is proving 2.4's inherited discipline SURVIVES Task 3's knob edit).

grep -q . "$REPO_ROOT/$E2E_SCRIPT" || FAILURES+=("B5 haystack guard: $E2E_SCRIPT absent or empty — the instrument-contract arm cannot run (fail loudly naming the precondition)")
if grep -q . "$REPO_ROOT/$E2E_SCRIPT"; then
	# RED half: the extended timing arm's MACHINE-PRODUCED ms counters are absent from the script bytes.
	# Pinned proposed marker (DEV-final, re-anchor recorded): a parseable numeric counter line under it;
	# console-text guessing = contract violation (D-26-1). Lands with Task 2 in the same wave as the gate.
	if ! grep -qF -- 'COLD_START_TO_INTERACTIVE_MS=' "$REPO_ROOT/$E2E_SCRIPT"; then
		FAILURES+=("B5-instrument-contract: NAMED RED — machine-produced ms counter marker 'COLD_START_TO_INTERACTIVE_MS=' ABSENT from $E2E_SCRIPT bytes (the extended cold-start timing arm lands Task 2 with the gate; D-26-1: never console-text guessed)")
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
		"PRECONDITION-MISSING: host adb listener absent" \
		"PRECONDITION-MISSING: dev build artifact absent" \
		"PRECONDITION-MISSING: scheme deep-link unresolved" \
		"satisfied by provisioning, not probed" \
		"SHELL_COLD_OPEN_MAESTRO_TIMEOUT"; do
		grep -qF -- "$needle" "$REPO_ROOT/$E2E_SCRIPT" \
			|| FAILURES+=("B5 P-discipline byte-preservation (GREEN guard): $E2E_SCRIPT no longer carries '$needle' — 2.4's inherited fail-closed discipline was altered (drift, named)")
	done
fi

# ── B6 — ci.yml wiring: the budget harness named EXPLICITLY in the gates job (2.1/2.2 lesson).
grep -q . "$REPO_ROOT/.github/workflows/ci.yml" || FAILURES+=("B6 haystack guard: ci.yml absent or empty")
if grep -q . "$REPO_ROOT/.github/workflows/ci.yml"; then
	grep -qF -- "check-skeleton-shape" "$REPO_ROOT/.github/workflows/ci.yml" \
		|| FAILURES+=("B6 haystack guard: Hygiene gates loop absent from ci.yml — the file is not in its expected shape (precondition, named)")
	if ! grep -qF -- 'check-cold-start-budget' "$REPO_ROOT/.github/workflows/ci.yml"; then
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

summarize "cold-start budget gate (D-26-1; B1–B6 + X4a)"
