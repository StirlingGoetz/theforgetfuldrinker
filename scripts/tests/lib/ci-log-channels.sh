# Sourced (not executed) by scripts/tests/test-ci-behavior.sh (and its
# --selftest). Deterministic evidence-channel machine for the live CI-behavior
# probes' named-log needles. Requires: gh, and $SCRATCH_BASE set by the caller.

# Named bound (the 1.5-recorded class, single source for the check + the
# verdict wording): 360 s total regardless of channel.
CI_LOG_CHANNELS_BOUND_S="${CI_LOG_CHANNELS_BOUND_S:-360}"

cnote() { printf '%s\n' ".. channel: $*" >&2; }

# fetch_log_needle <run-id> <needle> — two channels, DEFINITIVE-FIRST (F-24-1
# hardening, loop-manual no-false-green convention 3 — racing channels are not
# trusted for close-out; the pre-hardening variant interleaved both channels
# every 15 s, so a run whose slow-GitHub-day archive lag exceeded the 6-min
# bound missed the needle even though the definitive Jobs-API stream (fetched
# post-hoc, 399895 B) contains it — two in-session misses at the 2.4 step-5
# terminal, the 1.5-recorded lag class recurring):
#  channel 1 (definitive): per-job logs via the Jobs API (`gh api
#     .../actions/jobs/<id>/logs`), probed every tick until EVERY failed job's
#     log is READY (endpoint returns a non-empty body — a 404/empty body means
#     log storage is still lagging the job-completion event) AND the failed-job
#     list is stable across two consecutive ticks (the run is already
#     `completed` from wait_done, so the set is final once stable). Completeness
#     is the vacuity guard: a READY-and-STABLE stream holds the full job logs,
#     so a needle absent from it is a FINAL verdict — the CI log itself never
#     named it (a real CI/harness defect, never a propagation race) and the
#     hunt stops there.
#  channel 2 (slow fallback): `gh run view --log` archive — sampled every tick
#     WHILE channel 1 is not ready (log/API storage lag past completion is the
#     1.4 replay-2 + 1.5 slow-day class; archives propagate job-by-job, early
#     non-empty archives lack late jobs), and NEVER sampled once channel 1 is
#     ready: the definitive stream is authoritative and the archive can only
#     RESCUE a needle the definitive channel could not fetch — it can never
#     override a complete definitive verdict. STABILITY GATE (the 2.4 6a live
#     re-run proved the class: a completed run's archive still propAGATES
#     job-by-job AFTER completion — a tick-1 archive can hold an early job's
#     log while the late job's lines are still trickling in, so a needle hit
#     there is a PARTIAL union and a second-needle consumer greps a stream
#     that is missing the late job entirely): a needle match counts only when
#     the archive is STABLE — two consecutive observations with unchanged
#     byte count AND unchanged job set. On a `completed` run the archive grows
#     monotonically to a fixed point, so stable ⇒ complete. A needle seen only
#     in a still-growing archive is recorded (never a success) and the bound
#     exhaustion names that state explicitly.
# Evidence: every tick records BOTH channels' state to stderr (`.. channel:`
# lines — jobs-api ready x/y + bytes + list-stability, archive empty/non-empty
# + bytes + needle status) so the run record shows both channels' behavior;
# EVERY terminal verdict (success or timeout/mis-naming) names the deciding
# channel + counts on stderr. stdout carries ONLY the matched log stream
# (callers capture it via command substitution — a subshell, so no globals
# may be expected to survive the call).
fetch_log_needle() {
	local rid="$1" needle="$2" slug out
	local t0 now tick jid2 name line f b ready_n ready_b combined list_prev list_t total_j complete archive_seen ab jobs_ab ab_prev jobs_prev needle_unstable seen_def_state
	slug="$(gh repo view --json nameWithOwner --jq '.nameWithOwner')"
	t0="$(date +%s)"
	archive_seen=0
	list_prev=""
	ab_prev=""
	jobs_prev=""
	needle_unstable=0
	seen_def_state="no job list (metadata still lagging)"
	for tick in $(seq 1 24); do
		now="$(date +%s)"
		[ $((now - t0)) -lt "$CI_LOG_CHANNELS_BOUND_S" ] || break
		# --- channel 1 (definitive): failed-job list + per-job log readiness ---
		list_t="$(gh run view "$rid" --json jobs --jq '.jobs[] | select(.conclusion=="failure") | "\(.databaseId)\t\(.name)"' 2>/dev/null || true)"
		combined=""; ready_n=0; ready_b=0
		if [ -n "$list_t" ]; then
			while IFS= read -r line; do
				[ -n "$line" ] || continue
				jid2="${line%%	*}"; name="${line#*	}"
				f="$SCRATCH_BASE/joblog-$rid-$jid2.txt"
				if gh api "repos/$slug/actions/jobs/$jid2/logs" > "$f" 2>/dev/null && [ -s "$f" ]; then
					b="$(wc -c < "$f")"
					combined+="$(cat "$f")
"
					ready_n=$((ready_n + 1)); ready_b=$((ready_b + b))
					rm -f "$f"
				fi
			done <<< "$list_t"
		fi
		total_j="$(printf '%s' "$list_t" | grep -c $'[^[:space:]]' || true)"
		complete=0
		[ -n "$list_t" ] && [ "$list_t" = "$list_prev" ] && [ "$ready_n" -eq "$total_j" ] && [ "$ready_n" -gt 0 ] && complete=1
		if [ -n "$list_t" ]; then
			seen_def_state="last state: ${ready_n}/${total_j} logs ready (${ready_b} B), list stable: $([ "$list_t" = "$list_prev" ] && echo yes || echo no)"
		fi
		cnote "tick $(printf '%02d' "$tick"): jobs-api definitive — failed jobs listed: ${total_j}, logs ready: ${ready_n}/${total_j} (${ready_b} B), list stable: $([ "$list_t" = "$list_prev" ] && [ -n "$list_t" ] && echo yes || echo no)"
		if [ "$complete" -eq 1 ]; then
			# DEFINITIVE AND COMPLETE: the verdict is final (no archive race).
			if printf '%s' "$combined" | grep -qiF -- "$needle"; then
				cnote "VERDICT: needle '$needle' FOUND via the definitive jobs-api channel (complete stream: ${ready_n} failed jobs, ${ready_b} B, tick ${tick}) — archive channel not consulted"
				printf '%s' "$combined"; return 0
			fi
			cnote "VERDICT: definitive jobs-api stream is COMPLETE (stable list, ${ready_n}/${total_j} logs, ${ready_b} B, tick ${tick}) and holds NO '$needle' — the CI log itself never named it: a real CI/harness defect, not a propagation race (archive channel never consulted)"
			return 1
		fi
		list_prev="$list_t"
		# --- channel 2 (slow fallback): sampled only while the definitive is not ready ---
		out="$(gh run view "$rid" --log 2>/dev/null || true)"
		if [ -n "$out" ]; then
			archive_seen=1
			ab="$(wc -c <<< "$out")"
			jobs_ab="$(printf '%s\n' "$out" | awk -F'\t' 'NR > 1 {print $1}' | sort -u | tr '\n' ' ')"
			if printf '%s' "$out" | grep -qiF -- "$needle"; then
				# STABILITY GATE: a needle in a still-growing archive is a
				# PARTIAL union (a late job's lines are still trickling in) —
				# it is recorded, never a verdict (the multi-needle consumers
				# grep the returned stream and would miss the late job).
				if [ -n "$ab_prev" ] && [ "$ab" = "$ab_prev" ] && [ "$jobs_ab" = "$jobs_prev" ]; then
					cnote "VERDICT: needle '$needle' FOUND via the archive fallback (definitive channel never produced a complete stream in the window; ${seen_def_state}; the archive stabilized at ${ab} B, jobs: ${jobs_ab}, tick ${tick}, unchanged across 2 observations) — success attributed NAMED to the FALLBACK channel"
					printf '%s' "$out"; return 0
				fi
				needle_unstable=1
				cnote "archive fallback — needle '$needle' PRESENT but the archive is still propagating (${ab} B vs prev ${ab_prev:-n/a}; job set changing) — a partial union is no verdict; waiting for stability (tick ${tick})"
			else
				cnote "archive fallback — non-empty (${ab} B, jobs: ${jobs_ab}; needle '$needle' ABSENT, tick ${tick}) — the 1.4/1.5 lag class: job-by-job propagation"
			fi
			ab_prev="$ab"; jobs_prev="$jobs_ab"
		else
			cnote "archive fallback — still empty (tick ${tick})"
		fi
		sleep 15
	done
	now="$(date +%s)"
	if [ "$needle_unstable" -eq 1 ]; then
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: '$needle' was observed in a still-propagating archive but NEVER in a STABLE one — job-by-job propagation outran the bound (the 1.5-recorded slow-GitHub-day class, or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	elif [ "$archive_seen" -eq 1 ]; then
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: non-empty at a prior tick but NO '$needle' in any observation — the 1.5-recorded slow-GitHub-day lag class (or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	else
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: NEVER non-empty — the 1.5-recorded slow-GitHub-day lag class (or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	fi
	return 1
}
