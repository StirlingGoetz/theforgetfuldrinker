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
# Runs only in the authenticated devcontainer loop session; deliberately absent
# from ci.yml itself.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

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

# fetch_log_needle <run-id> <needle> — two channels, in order:
#  1. per-job logs via the Jobs API (`gh api .../actions/jobs/<id>/logs`) — the
#     definitive stream for the RED-expected needles, available as soon as the
#     specific job completes (no archive propagation dependency);
#  2. `gh run view --log` archive — kept as fallback: archives propagate
#     job-by-job after a run completes (1.4 replay-2 evidence) and can lag past
#     the poll bound on slow GitHub days (1.5 terminal-step evidence 2026-08-14:
#     drift/vuln/ban conclusions correct at ~T+35 s, archive needles missing
#     for > 6 min).
# Retry until either channel yields the needle (6 min bound), then emit the log.
fetch_log_needle() {
	local rid="$1" needle="$2" out="" jid i slug
	slug="$(gh repo view --json nameWithOwner --jq '.nameWithOwner')"
	for i in $(seq 1 24); do
		out=""
		while IFS= read -r jid; do
			[ -n "$jid" ] || continue
			out+="$(gh api "repos/$slug/actions/jobs/$jid/logs" 2>/dev/null || true)"
		done < <(gh run view "$rid" --json jobs --jq '.jobs[] | select(.conclusion=="failure") | .databaseId' 2>/dev/null)
		if [ -n "$out" ] && printf '%s' "$out" | grep -qiF -- "$needle"; then
			printf '%s' "$out"; return 0
		fi
		out="$(gh run view "$rid" --log 2>/dev/null || true)"
		if [ -n "$out" ] && printf '%s' "$out" | grep -qiF -- "$needle"; then
			printf '%s' "$out"; return 0
		fi
		sleep 15
	done
	return 1
}

# --- Case a: lockfile drift -----------------------------------------------------
if mkcase lockfile-drift; then
	sed -i '0,/  version: /s/  version: .*/  version: 0.0.0-ci-probe/' "$SCRATCH_REPO/pnpm-lock.yaml"
	if run_case "lockfile-drift" "ci.yml"; then
		if [ "$RES_CONCL" != "failure" ]; then
			FAILURES+=("lockfile-drift: expected ci.yml FAILURE, got '$RES_CONCL'")
		else
			log="$(fetch_log_needle "$RES_RID" "pnpm-lock.yaml drift")" \
				|| FAILURES+=("lockfile-drift: failure log never named the drift diagnostic (6 min retries)")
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
					|| FAILURES+=("vuln-dep: failure log never named the vulnerable package (6 min retries)")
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
				|| FAILURES+=("network-ban: failure log never named the planted file (6 min retries)")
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
