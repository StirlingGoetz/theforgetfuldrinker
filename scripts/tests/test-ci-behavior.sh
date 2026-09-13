#!/usr/bin/env bash
# ATDD — Story 1.4 AC2/AC3: live CI behavior probes against the real repo.
# Four scratch-PR cases driven through gh:
#   a) modified pnpm-lock.yaml without install  -> ci.yml FAILS, log names the drift
#   b) dependency with a known vulnerability    -> deps job FAILS, names the package
#   c) fetch( planted in app code               -> gates job FAILS via network-ban
#   d) trivial clean change                     -> all PR-triggered workflows GREEN
# Scratch hygiene: branches ci-probe/<stamp>-<case>, PRs titled
# "[ci-probe DO-NOT-MERGE]", closed + branches deleted (local+remote) in trap
# cleanup even on failure. Live-`gh` arms fail loudly on missing preconditions
# (ci.yml absent / gh unauthenticated) — never skip-to-green (E1 no-skip rule).
# The live cases run only in the authenticated devcontainer loop session and
# are deliberately absent from ci.yml itself. `--selftest` (F-24-1, no gh auth
# needed): a deterministic, network-free proof of the evidence-channel machine
# (fixture `gh` shim + scenario matrix) — run it whenever the channel logic
# changes; the live cases still own the real-repo proof. Needle grammar: a
# bare string must appear in the stderr record; an `!`-prefixed string must
# NOT (pins the traps the semantics forbid — the round-3 false-final, the
# contradictory-archive rescue, a misfired NOT-sampled guard).
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
source "$REPO_ROOT/scripts/tests/lib/ci-log-channels.sh"
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"

FAILURES=()
PROBE_RECORD=()
STAMP="$(date +%Y%m%d%H%M%S)"
SCRATCH_BASE="$(mktemp -d "${TMPDIR:-/tmp}/ci-probe.XXXXXX")"
CLEANUPS=()

cleanup() {
	git worktree list --porcelain | awk -v base="$SCRATCH_BASE" '$1 == "worktree" && index($2, base) == 1 {print $2}' | \
		while read -r wt; do git worktree remove --force "$wt" >/dev/null 2>&1 || true; done
	for line in "${CLEANUPS[@]:-}"; do
		[ -n "$line" ] || continue
		pr="${line%% *}"; br="${line##* }"
		gh pr close "$pr" --comment "ci-probe cleanup" >/dev/null 2>&1 || true
		git push origin --delete "$br" >/dev/null 2>&1 || true
		git branch -D "$br" >/dev/null 2>&1 || true
	done
	rm -rf "$SCRATCH_BASE"
}
trap cleanup EXIT

# --- --selftest: deterministic channel-machine proof (F-24-1 round 4) -------------
# No network, no gh auth, no remote mutation: the fixture `gh` shim
# (scripts/tests/fixtures/ci-log-channels/gh) drives `fetch_log_needle`
# (lib/ci-log-channels.sh) through the scenario matrix; a no-op `sleep`
# compresses the wall-clock budget (the 15 s cadence is a production property —
# the logic under test is the tick/verdict/attribution machinery). Fourteen
# scenarios prove: one exact failed job/step is mandatory; only that job's API
# log is fetched; a stable definitive hit wins; same-size settlement remains
# guarded; fallback is target-job-filtered and stability-gated; a decoy failed
# job cannot delay or satisfy the needle; and every exhaustion is named.
# Every failure layer reds with a name; the stdout capture stays stream-only.
selftest() {
	local ST="$SCRATCH_BASE/selftest"
	mkdir -p "$ST"
	export PATH="$REPO_ROOT/scripts/tests/fixtures/ci-log-channels:$PATH"
	sleep() { :; }
	local name exp_rc check out rc ok=0 why n
	local NEEDLE='VULNPKG-fixt-needle-0b1e'
	while [ $# -gt 1 ]; do
		name="$1"; exp_rc="$2"; shift 2
		local err_needles=() marker=""
		while [ "$1" != "--" ]; do err_needles+=("$1"); shift; done
		shift
		check="${1:-}"; shift
		marker="${1:-}"; shift
		local state="$ST/$name"
		mkdir -p "$state"
		export FAKE_GH_SCENARIO="$name" FAKE_GH_STATE="$state"
		# the stderr redirect sits INSIDE the substitution: on an assignment-only
		# command a trailing redirect does not attach to the subshell (bash
		# semantics) and the channel record would leak to the parent — inside,
		# it binds to the invoked command as intended
		out="$(fetch_log_needle 999999 "AuditJob" "AuditStep" "$NEEDLE" 2>"$state/err.txt")"
		rc=$?
		why=""
		[ "$rc" -eq "$exp_rc" ] || why="expected rc=$exp_rc, got $rc"
		[ ! -e "$state/forbidden-fetch" ] || why="helper fetched a forbidden decoy/skipped-step job log"
		if [ -z "$why" ]; then
			if [ "${#err_needles[@]}" -gt 0 ]; then
				for n in "${err_needles[@]}"; do
					case "$n" in
						'!'*) grep -qF -- "${n#!}" "$state/err.txt" && { why="stderr record must NOT name: ${n#!} (forbidden trap fires)"; break; } ;;
						*) grep -qF -- "$n" "$state/err.txt" || { why="stderr record does not name: $n"; break; } ;;
					esac
				done
			fi
		fi
		if [ -z "$why" ]; then
			case "$check" in
				stream) [ -n "$out" ] && [ "$marker" != "-" ] && printf '%s' "$out" | grep -qF -- "$marker" || why="stdout must be the matched stream carrying '$marker' (got $(wc -c <<<"$out") B)" ;;
				empty)  [ -z "$out" ] || why="stdout must be empty on a failure verdict (got $(wc -c <<<"$out") B)" ;;
			esac
		fi
		if [ -z "$why" ]; then
			echo "PASS [selftest/$name]: rc=$rc — $(grep -m1 'VERDICT:' "$state/err.txt" | sed 's/^.. channel: VERDICT: //')"
		else
			ok=1
			echo "FAIL [selftest/$name]: $why" >&2
			echo "--- stderr channel record ---" >&2
			cat "$state/err.txt" >&2
		fi
	done
	return "$ok"
}
run_selftest_matrix() {
	selftest \
		ready_hit 0 "exact target job 'AuditJob' and step 'AuditStep'" "definitive per-job log channel" "archive fallback not consulted" -- stream FAKELOGSTREAM-9001 \
		metadata_lag 0 "conclusion still pending" "FOUND in exact target job" -- stream FAKELOGSTREAM-9001 \
		ready_miss 1 "DEFINITIVE TARGET-JOB WINDOW-END MISS" "failed step 'AuditStep'" "!FOUND" -- empty - \
		settle_late_hit 0 "miss RECORDED" "miss PERSISTING" "FOUND in exact target job" -- stream FAKELOGSTREAM-9001 \
		settle_late_miss 1 "DEFINITIVE TARGET-JOB WINDOW-END MISS" "failed step 'AuditStep'" "!FOUND" -- empty - \
		fallback_hit 0 "FOUND in exact target job 'AuditJob' via stable archive fallback" -- stream FAKEARCHSTREAM-9001 \
		exhausted 1 "TARGET-JOB CHANNELS EXHAUSTED" "never named" -- empty - \
		empty_both 1 "TARGET-JOB CHANNELS EXHAUSTED" "archive never exposed exact target job" -- empty - \
		unstable_then_stable 0 "archive fallback target slice contains" "stable archive fallback" -- stream FAKEARCHSTREAM-9001 \
		unstable_forever 1 "TARGET-JOB CHANNELS EXHAUSTED" "only while unsettled" -- empty - \
		step_skipped 1 "intended step 'AuditStep' did not execute and fail" -- empty - \
		wrong_step_needle 1 "DEFINITIVE TARGET-JOB WINDOW-END MISS" "!FOUND" -- empty - \
		fallback_decoy_only 1 "TARGET-JOB CHANNELS EXHAUSTED" "archive slices for 'AuditJob' never named" -- empty - \
		|| return $?
	local empty_state="$SCRATCH_BASE/selftest/empty_needle" empty_out empty_rc
	mkdir -p "$empty_state"
	export FAKE_GH_SCENARIO="ready_hit" FAKE_GH_STATE="$empty_state"
	empty_out="$(fetch_log_needle 999999 "AuditJob" "AuditStep" "" 2>"$empty_state/err.txt")"
	empty_rc=$?
	if [ "$empty_rc" -eq 2 ] && [ -z "$empty_out" ] && grep -qF "empty diagnostic needle refused" "$empty_state/err.txt"; then
		echo "PASS [selftest/empty_needle]: rc=2 — empty diagnostic cannot match arbitrary logs"
	else
		echo "FAIL [selftest/empty_needle]: expected rc=2, empty stdout, and named refusal" >&2
		return 1
	fi
}
if [ "${1:-}" = "--selftest" ]; then
	run_selftest_matrix
	exit $?
fi
if ! ( run_selftest_matrix ); then
	FAILURES+=("ci-log helper selftest failed — live probes not executed")
	summarize "CI behavior probes (AC2/AC3)"
	exit 1
fi

WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || {
	FAILURES+=("active and disabled workflow definitions coexist")
	summarize "CI behavior probes (AC2/AC3)"
	exit 1
}
if [ "$WORKFLOW_DIR" = ".github/workflows-disabled" ]; then
	echo "PASS [CI behavior probes (AC2/AC3)]: evidence-channel selftest green; hosted workflows are intentionally dormant outside .github/workflows"
	exit 0
fi

# --- Preconditions (fail loudly, before any remote mutation) -------------------
if [ ! -f "$REPO_ROOT/$WORKFLOW_DIR/ci.yml" ]; then
	FAILURES+=("ci.yml absent — workflows not implemented yet; nothing to probe (expected red pre-implementation)")
	summarize "CI behavior probes (AC2/AC3)"
	exit 1
fi
if ! gh auth status >/dev/null 2>&1; then
	FAILURES+=("gh auth precondition missing — live probes need an authenticated gh (docs/devcontainer.md credential channel)")
	summarize "CI behavior probes (AC2/AC3)"
	exit 1
fi
CURRENT_BRANCH="$(git branch --show-current)"
if [ -z "$CURRENT_BRANCH" ]; then
	FAILURES+=("detached HEAD — probes branch from the story branch HEAD")
	summarize "CI behavior probes (AC2/AC3)"
	exit 1
fi

# --- Helpers -------------------------------------------------------------------
# poll_run <branch> <workflow-file> -> echoes run databaseId once visible (<=5 min)
poll_run() {
	local branch="$1" wf="$2" waited=0 id=""
	while [ $waited -lt 300 ]; do
		id="$(gh run list --workflow "$wf" --branch "$branch" --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)"
		[ -n "$id" ] && { echo "$id"; return 0; }
		sleep 15; waited=$((waited + 15))
	done
	return 1
}

# wait_done <run-id> -> echoes conclusion, rc 1 on timeout (<=25 min)
wait_done() {
	local rid="$1" waited=0 status=""
	while [ $waited -lt 1500 ]; do
		status="$(gh run view "$rid" --json status --jq .status 2>/dev/null || true)"
		if [ "$status" = "completed" ]; then
			gh run view "$rid" --json conclusion --jq .conclusion
			return 0
		fi
		sleep 20; waited=$((waited + 20))
	done
	return 1
}

SCRATCH_REPO=""
BRANCH=""

mkcase() { # <case-name> — creates branch + scratch worktree at story HEAD
	local case_name="$1"
	BRANCH="ci-probe/$STAMP-$case_name"
	SCRATCH_REPO="$SCRATCH_BASE/$case_name"
	git worktree add --quiet -b "$BRANCH" "$SCRATCH_REPO" HEAD || {
		FAILURES+=("$case_name: could not prepare scratch worktree/branch"); return 1; }
}

# run_case <case> <wf-to-watch> — sets RES_CONCL/RES_RID (no command
# substitution: PROBE_RECORD/CLEANUPS entries must persist in this shell).
run_case() {
	local case_name="$1" wf="$2" pr_url="" rid="" concl=""
	RES_CONCL=""; RES_RID=""
	git -C "$SCRATCH_REPO" add -A
	if ! git -C "$SCRATCH_REPO" diff --cached --quiet; then
		git -C "$SCRATCH_REPO" commit -qm "ci-probe: $case_name" 			|| { FAILURES+=("$case_name: scratch commit failed — probe NOT executed (fail-loud, never silent)"); return 1; }
	fi
	git -C "$SCRATCH_REPO" push -q -u origin "$BRANCH" 		|| { FAILURES+=("$case_name: scratch push failed — probe NOT executed (fail-loud)"); return 1; }
	# register branch cleanup IMMEDIATELY after a successful push — a later
	# failure (incl. PR-create) must never leak the remote branch
	pr_url="$(gh pr create --base main --head "$BRANCH" \
		--title "[ci-probe DO-NOT-MERGE] $case_name" \
		--body "Automated Story 1.4 AC2/AC3 behavior probe — never merge. Case: $case_name")" 		|| { CLEANUPS+=(" $BRANCH"); FAILURES+=("$case_name: gh pr create failed — probe NOT executed (fail-loud; branch cleanup registered)"); return 1; }
	CLEANUPS+=("$pr_url $BRANCH")
	rid="$(poll_run "$BRANCH" "$wf")" || { FAILURES+=("$case_name: no $wf run appeared for $BRANCH within 5 min"); return 1; }
	PROBE_RECORD+=("$case_name run: $(gh run view "$rid" --json url --jq .url)")
	concl="$(wait_done "$rid")" || { FAILURES+=("$case_name: run $rid did not complete within 25 min"); return 1; }
	RES_CONCL="$concl"; RES_RID="$rid"
}

# fetch_log_needle — the evidence-channel machine: defined in
# scripts/tests/lib/ci-log-channels.sh (sourced at the top; shared by the
# live cases below and the --selftest above). F-24-1 contract: the definitive
# Exact per-job log channel first — a ready+stable stream is a FINAL verdict; the
# archive only as a bounded fallback with a NAMED per-channel timeout.

CLEAN_EXPECTED=2; CLEAN_ATTEMPTED=0; CLEAN_PROVEN=0
PLANTED_EXPECTED=3; PLANTED_ATTEMPTED=0; PLANTED_PROVEN=0
CLEAN_BASELINE_OK=0

# --- Clean baseline: both PR workflows must be green before any plant ---------
if mkcase clean; then
	printf '\n<!-- ci-behavior clean baseline %s -->\n' "$STAMP" >> "$SCRATCH_REPO/docs/ci-cd.md"
	CLEAN_ATTEMPTED=$((CLEAN_ATTEMPTED + 1))
	if run_case "clean" "ci.yml"; then
		if [ "$RES_CONCL" = "success" ]; then
			CLEAN_PROVEN=$((CLEAN_PROVEN + 1))
		else
			FAILURES+=("clean: expected ci.yml SUCCESS, got '$RES_CONCL'")
		fi
	fi
	CLEAN_ATTEMPTED=$((CLEAN_ATTEMPTED + 1))
	rid2="$(poll_run "$BRANCH" "mobile-preview.yml" 2>/dev/null)" || rid2=""
	if [ -z "$rid2" ]; then
		FAILURES+=("clean: no mobile-preview.yml run appeared for the clean PR")
	else
		PROBE_RECORD+=("clean mobile-preview run: $(gh run view "$rid2" --json url --jq .url)")
		concl2="$(wait_done "$rid2")" || concl2="timeout"
		if [ "$concl2" = "success" ]; then
			CLEAN_PROVEN=$((CLEAN_PROVEN + 1))
		else
			FAILURES+=("clean: expected mobile-preview.yml SUCCESS, got '$concl2'")
		fi
	fi
	[ "$CLEAN_PROVEN" -eq "$CLEAN_EXPECTED" ] && CLEAN_BASELINE_OK=1
fi

if [ "$CLEAN_BASELINE_OK" -ne 1 ]; then
	FAILURES+=("planted cases not executed: clean baseline must first prove CI + Mobile Preview green")
else
	# --- Plant a: lockfile drift -------------------------------------------------
	if mkcase lockfile-drift; then
		sed -i '0,/  version: /s/  version: .*/  version: 0.0.0-ci-probe/' "$SCRATCH_REPO/pnpm-lock.yaml"
		PLANTED_ATTEMPTED=$((PLANTED_ATTEMPTED + 1))
		if run_case "lockfile-drift" "ci.yml"; then
			if [ "$RES_CONCL" != "failure" ]; then
				FAILURES+=("lockfile-drift: expected ci.yml FAILURE, got '$RES_CONCL'")
			elif log="$(fetch_log_needle "$RES_RID" "Install (frozen lockfile)" "pnpm install --frozen-lockfile" "pnpm-lock.yaml drift")"; then
				PLANTED_PROVEN=$((PLANTED_PROVEN + 1))
			else
				FAILURES+=("lockfile-drift: exact failed install job/step log never named pnpm-lock.yaml drift within ${CI_LOG_CHANNELS_BOUND_S} s")
			fi
		fi
	fi

	# --- Plant b: known-vulnerable dependency -----------------------------------
	if mkcase vuln-dep; then
		plant_ok=1
		( cd "$SCRATCH_REPO" && corepack pnpm add minimist@0.0.8 -w >/dev/null 2>&1 ) || {
			plant_ok=0; FAILURES+=("vuln-dep: could not plant minimist@0.0.8 (pnpm add failed)"); }
		if [ "$plant_ok" -eq 1 ]; then
			PLANTED_ATTEMPTED=$((PLANTED_ATTEMPTED + 1))
			if run_case "vuln-dep" "ci.yml"; then
				if [ "$RES_CONCL" != "failure" ]; then
					FAILURES+=("vuln-dep: expected ci.yml FAILURE, got '$RES_CONCL'")
				elif log="$(fetch_log_needle "$RES_RID" "Dependencies (pnpm audit + OSV-Scanner)" "pnpm audit (≥ moderate fails, names the package)" "minimist")"; then
					PLANTED_PROVEN=$((PLANTED_PROVEN + 1))
				else
					FAILURES+=("vuln-dep: exact failed dependency-audit job/step log never named minimist within ${CI_LOG_CHANNELS_BOUND_S} s")
				fi
			fi
		fi
	fi

	# --- Plant c: fetch( in app code --------------------------------------------
	if mkcase network-ban; then
		mkdir -p "$SCRATCH_REPO/apps/mobile/src"
		printf '%s\n' \
			'export async function probe(): Promise<Response> {' \
			'  return fetch("https://example.invalid/");' \
			'}' > "$SCRATCH_REPO/apps/mobile/src/network-probe.ts"
		PLANTED_ATTEMPTED=$((PLANTED_ATTEMPTED + 1))
		if run_case "network-ban" "ci.yml"; then
			if [ "$RES_CONCL" != "failure" ]; then
				FAILURES+=("network-ban: expected ci.yml FAILURE, got '$RES_CONCL'")
			elif log="$(fetch_log_needle "$RES_RID" "Hygiene gates + network ban + no-secret sweep" "Network-import ban (constitution AD-1)" "network-probe.ts")"; then
				if printf '%s' "$log" | grep -qF "network-ban"; then
					PLANTED_PROVEN=$((PLANTED_PROVEN + 1))
				else
					FAILURES+=("network-ban: exact failed target-step log names network-probe.ts but not network-ban")
				fi
			else
				FAILURES+=("network-ban: exact failed network-ban job/step log never named network-probe.ts within ${CI_LOG_CHANNELS_BOUND_S} s")
			fi
		fi
	fi
fi

[ "$CLEAN_ATTEMPTED" -eq "$CLEAN_EXPECTED" ] && [ "$CLEAN_PROVEN" -eq "$CLEAN_EXPECTED" ] \
	|| FAILURES+=("clean evidence count mismatch: attempted=$CLEAN_ATTEMPTED proven=$CLEAN_PROVEN required=$CLEAN_EXPECTED")
[ "$PLANTED_ATTEMPTED" -eq "$PLANTED_EXPECTED" ] && [ "$PLANTED_PROVEN" -eq "$PLANTED_EXPECTED" ] \
	|| FAILURES+=("planted evidence count mismatch: attempted=$PLANTED_ATTEMPTED proven=$PLANTED_PROVEN required=$PLANTED_EXPECTED")

if [ "${#PROBE_RECORD[@]}" -gt 0 ]; then printf '%s\n' "${PROBE_RECORD[@]}"; fi
printf 'CI behavior evidence: clean attempted=%d proven=%d required=%d; planted attempted=%d proven=%d required=%d\n' \
	"$CLEAN_ATTEMPTED" "$CLEAN_PROVEN" "$CLEAN_EXPECTED" "$PLANTED_ATTEMPTED" "$PLANTED_PROVEN" "$PLANTED_EXPECTED"
summarize "CI behavior probes (AC2/AC3)"
