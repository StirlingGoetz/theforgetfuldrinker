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
# the logic under test is the tick/verdict/attribution machinery). The 9
# scenarios prove: (1) a definitive hit is immediate-final and the archive is
# never consulted (ready_hit); (2) a complete-and-absent definitive holds its
# miss epoch to the window end — a contradictory needle-bearing archive is
# UNREACHABLE once the definitive is complete (ready_miss; the pre-hardening
# interleave would have false-passed); (3) the live incident — a same-size
# settlement replace landing after the miss epoch RE-OPENS it: settling INTO
# the needle is a hit on the re-stabilized pair (settle_late_hit; round 3's
# single-confirmation semantics would have false-finalized the miss), and
# settling into another needle-absent content is a window-end miss that NAMES
# the mid-window re-settlement (settle_late_miss); (4) a never-ready
# definitive falls back to the STABILITY-gated archive, attributed NAMED to
# the FALLBACK channel (fallback_hit), a partial-union hit refused until the
# archive stabilizes (unstable_then_stable); (5) bound exhaustion is a NAMED
# per-channel timeout including a needle seen only in a still-propagating
# archive (exhausted / empty_both / unstable_forever) — never a silent pass.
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
		out="$(fetch_log_needle 999999 "$NEEDLE" 2>"$state/err.txt")"
		rc=$?
		why=""
		[ "$rc" -eq "$exp_rc" ] || why="expected rc=$exp_rc, got $rc"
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
if [ "${1:-}" = "--selftest" ]; then
	selftest \
		ready_hit 0 "FOUND via the definitive jobs-api channel" "archive channel not consulted" "!FOUND via the archive fallback" "!BOTH CHANNELS EXHAUSTED" -- stream FAKELOGSTREAM-9001 \
		ready_miss 1 "DEFINITIVE WINDOW-END MISS" "never named it" "NOT sampled" "!FOUND via the archive fallback" -- empty - \
		settle_late_hit 0 "miss RECORDED" "PERSISTING" "NOT sampled" "FOUND via the definitive jobs-api channel" "!DEFINITIVE WINDOW-END MISS" "!RE-OPENED" -- stream FAKELOGSTREAM-9001 \
		settle_late_miss 1 "RE-OPENED" "RE-SETTLED" "DEFINITIVE WINDOW-END MISS" "never named it" "!FOUND via the archive fallback" -- empty - \
		fallback_hit 0 "FOUND via the archive fallback" "FALLBACK channel" "waiting for stability" "!NOT sampled" -- stream FAKEARCHSTREAM-9001 \
		exhausted 1 "BOTH CHANNELS EXHAUSTED" "non-empty at a prior tick but NO" -- empty - \
		empty_both 1 "BOTH CHANNELS EXHAUSTED" "NEVER non-empty" -- empty - \
		unstable_then_stable 0 "FOUND via the archive fallback" "waiting for stability" "unchanged across 2 observations" -- stream FAKEARCHSTREAM-9001 \
		unstable_forever 1 "BOTH CHANNELS EXHAUSTED" "NEVER in a STABLE one" -- empty -
	exit $?
fi

# --- Preconditions (fail loudly, before any remote mutation) -------------------
if [ ! -f "$REPO_ROOT/.github/workflows/ci.yml" ]; then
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
# Jobs-API channel first — a ready+stable stream is a FINAL verdict; the
# archive only as a bounded fallback with a NAMED per-channel timeout.

# --- Case a: lockfile drift -----------------------------------------------------
if mkcase lockfile-drift; then
	sed -i '0,/  version: /s/  version: .*/  version: 0.0.0-ci-probe/' "$SCRATCH_REPO/pnpm-lock.yaml"
	if run_case "lockfile-drift" "ci.yml"; then
		if [ "$RES_CONCL" != "failure" ]; then
			FAILURES+=("lockfile-drift: expected ci.yml FAILURE, got '$RES_CONCL'")
		else
			log="$(fetch_log_needle "$RES_RID" "pnpm-lock.yaml drift")" \
				|| FAILURES+=("lockfile-drift: failure log never named the drift diagnostic (bound ${CI_LOG_CHANNELS_BOUND_S} s, single-sourced from lib/ci-log-channels.sh; the channel verdict on stderr names the exhausted channel + why)")
		fi
	fi
fi

# --- Case b: vulnerable dependency ----------------------------------------------
if mkcase vuln-dep; then
	plant_ok=1
	( cd "$SCRATCH_REPO" && corepack pnpm add minimist@0.0.8 -w >/dev/null 2>&1 ) || {
		plant_ok=0; FAILURES+=("vuln-dep: could not plant minimist@0.0.8 (pnpm add failed)"); }
	if [ "$plant_ok" -eq 1 ]; then
		if run_case "vuln-dep" "ci.yml"; then
			if [ "$RES_CONCL" != "failure" ]; then
				FAILURES+=("vuln-dep: expected ci.yml FAILURE, got '$RES_CONCL'")
			else
				log="$(fetch_log_needle "$RES_RID" "minimist")" \
					|| FAILURES+=("vuln-dep: failure log never named the vulnerable package (bound ${CI_LOG_CHANNELS_BOUND_S} s, single-sourced from lib/ci-log-channels.sh; the channel verdict on stderr names the exhausted channel + why)")
			fi
		fi
	fi
fi

# --- Case c: fetch( in app code ---------------------------------------------------
if mkcase network-ban; then
	mkdir -p "$SCRATCH_REPO/apps/mobile/src"
	cat > "$SCRATCH_REPO/apps/mobile/src/network-probe.ts" <<'EOF'
export async function probe(): Promise<Response> {
	return fetch("https://example.invalid/");
}
EOF
	if run_case "network-ban" "ci.yml"; then
		if [ "$RES_CONCL" != "failure" ]; then
			FAILURES+=("network-ban: expected ci.yml FAILURE, got '$RES_CONCL'")
		else
				log="$(fetch_log_needle "$RES_RID" "network-probe.ts")" \
					|| FAILURES+=("network-ban: failure log never named the planted file (bound ${CI_LOG_CHANNELS_BOUND_S} s, single-sourced from lib/ci-log-channels.sh; the channel verdict on stderr names the exhausted channel + why)")
			printf '%s' "$log" | grep -qF "network-ban" \
				|| FAILURES+=("network-ban: failure log does not name the network-ban gate")
		fi
	fi
fi

# --- Case d: clean PR green -------------------------------------------------------
if mkcase clean; then
	if run_case "clean" "ci.yml"; then
		[ "$RES_CONCL" = "success" ] || FAILURES+=("clean: expected ci.yml SUCCESS, got '$RES_CONCL'")
	fi
	rid2="$(poll_run "$BRANCH" "mobile-preview.yml" 2>/dev/null)" || rid2=""
	if [ -z "$rid2" ]; then
		FAILURES+=("clean: no mobile-preview.yml run appeared for the clean PR")
	else
		PROBE_RECORD+=("clean mobile-preview run: $(gh run view "$rid2" --json url --jq .url)")
		concl2="$(wait_done "$rid2")" || concl2="timeout"
		[ "$concl2" = "success" ] || FAILURES+=("clean: expected mobile-preview.yml SUCCESS, got '$concl2'")
	fi
fi

if [ "${#PROBE_RECORD[@]}" -gt 0 ]; then printf '%s\n' "${PROBE_RECORD[@]}"; fi
summarize "CI behavior probes (AC2/AC3)"
