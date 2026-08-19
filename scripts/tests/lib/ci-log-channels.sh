# Sourced (not executed) by scripts/tests/test-ci-behavior.sh (and its
# --selftest). Deterministic evidence-channel machine for the live CI-behavior
# probes' named-log needles. Requires: gh, and $SCRATCH_BASE set by the caller.

# Named bound (the 1.5-recorded class, single source for the check + the
# cap + the verdict wording): 360 s total regardless of channel. The
# window has exactly ONE representation: CI_LOG_CHANNELS_BOUND_S. The
# loop's tick cap (CI_LOG_CHANNELS_TICKS_MAX, below) is a DERIVATION of
# it (ceil(bound / cadence) — 24 at the 360 s / 15 s defaults), never a
# second representation: any bound override moves the cap with it, so
# the watched window can never freeze at a value the verdict wording
# does not name (F-6b-1, the 6b review's one finding: the former literal
# `seq 1 24` was inert only by the coincidence 24×15≡360, not by
# derivation).
CI_LOG_CHANNELS_BOUND_S="${CI_LOG_CHANNELS_BOUND_S:-360}"

# Named tick cadence (production property, single-sourced the same way;
# --selftest compresses it via the caller's no-op sleep shadow, so the
# selftest stays network-free and the fixture's logical tick count is
# unchanged): 15 s between fetches.
CI_LOG_CHANNELS_TICK_S="${CI_LOG_CHANNELS_TICK_S:-15}"

# Hard tick cap DERIVED from the single-sourced bound + cadence (F-6b-1
# repair): ceil(BOUND / TICK_S) — 24 at the defaults. The in-loop time
# check (below) remains the precise wall-clock enforcement; this cap is
# the iteration twin of the same named bound and admits exactly the
# ticks the time check admits at the documented cadence, so it can never
# end the watched window early.
CI_LOG_CHANNELS_TICKS_MAX=$(( (CI_LOG_CHANNELS_BOUND_S + CI_LOG_CHANNELS_TICK_S - 1) / CI_LOG_CHANNELS_TICK_S ))

cnote() { printf '%s\n' ".. channel: $*" >&2; }

# fetch_log_needle <run-id> <needle> — two channels, DEFINITIVE-FIRST (F-24-1
# round 4, loop-manual no-false-green convention 3 — racing channels are not
# trusted for close-out):
#  channel 1 (definitive): per-job logs via the Jobs API (`gh api
#     .../actions/jobs/<id>/logs`), probed every tick until EVERY failed job's
#     log is READY — CONTENT-STABLE: two consecutive fetches with IDENTICAL
#     size + md5 (an availability check alone is not readiness — the 2.4 6a
#     live rounds proved the class: the endpoint serves a FINAL byte count
#     while the log CONTENT is still settling) — AND the failed-job list is
#     STABLE across two consecutive ticks (the run is already `completed`
#     from wait_done, so the set is final once stable).
#     VERDICT RULES (round 4 — each live round proved the race one level
#     deeper: round 1 = the archive lag, round 2 = the archive's partial
#     union + the size-final/content-settling race, round 3 = a same-size
#     settlement replace landing AFTER the single confirmation tick — the
#     round-3 battery's post-hoc fetch, byte-identical sizes, held the needle
#     8x where the confirmed-miss stream held it 0x):
#     - a HIT in a content-stable complete stream is an IMMEDIATE FINAL
#       verdict (direction argument: log settlement CONVERGES — a same-size
#       replace converges partial content toward the final log; logged lines
#       are never un-logged — so a needle seen in settled content was really
#       logged). The archive is never consulted.
#     - a MISS in a content-stable complete stream is RECORDED, never
#       decided: the miss epoch (first stable-and-absent content) takes
#       effect only at the window end, if the content stayed
#       STABLE-AND-ABSENT from the epoch tick to the bound — the full named
#       window is the only non-racing anchor available against a settlement
#       tail of unknown length. A RE-SETTLEMENT (a complete tick shows
#       changed size/md5 vs the epoch) RE-OPENS the epoch; the settled
#       stream may settle INTO the needle (→ a hit is final) or into a new
#       needle-absent epoch (→ the verdict restarts). A transient per-job
#       fetch lag never re-opens: only the all-jobs-stable picture is
#       evidence.
#     - the bound window is the hard cap (the loop's tick cap is DERIVED
#       from it — ceil(bound/cadence), see header — so the representations
#       cannot diverge): a window end with the content still unsettled (or
#       the failed-job set never holding stable) is a NAMED
#       exhaustion (the slow-settlement race class; the manual re-fetch
#       one-liner prints) — never a silent pass. A window end on a
#       stable-and-absent epoch is the NAMED window-end miss: "the CI log
#       itself never named it, to the reach of the named bound" (recorded
#       residual: a settlement tail longer than the bound cannot be
#       excluded; the manual re-fetch is the counter-procedure).
#  channel 2 (slow fallback): `gh run view --log` archive — sampled every
#     tick ONLY WHILE the definitive channel has never been complete, and
#     NEVER SAMPLED once it is (round 4 tightens round 3's pending-miss
#     sampling: a complete definitive stream is authoritative; the archive
#     can only RESCUE a needle the definitive channel could not fetch — it
#     can never override it, and a contradictory needle-bearing archive must
#     be UNREACHABLE — the ready_miss selftest pins it). STABILITY GATE
#     (the round-1 live re-run proved the class: a completed run's archive
#     propagates job-by-job AFTER completion — a hit in a still-growing
#     archive is a PARTIAL union): a needle counts only on a STABLE archive
#     (two consecutive observations, unchanged bytes + job set; on a
#     `completed` run the archive grows monotonically to a fixed point, so
#     stable ⇒ complete). A rescued needle is attributed NAMED to the
#     FALLBACK channel; a needle seen only in a still-growing archive is
#     recorded, never a verdict.
# Evidence: every tick records BOTH channels' state to stderr (`.. channel:`
# lines — jobs-api ready x/y + bytes + list stability; archive empty/
# non-empty + bytes + needle status, or the explicit NOT-sampled record once
# the definitive is complete) so the run record shows both channels'
# behavior; EVERY terminal verdict (hit / window-end miss / per-channel
# exhaustion) names the deciding channel + counts on stderr. stdout carries
# ONLY the matched log stream (callers capture it via command substitution —
# a subshell, so no globals may be expected to survive the call).
fetch_log_needle() {
	local rid="$1" needle="$2" slug out
	local t0 now tick jid2 name line f b m ready_n ready_b combined list_prev list_t total_j complete archive_seen ab jobs_ab ab_prev jobs_prev needle_unstable seen_def_state pending_miss miss_snap miss_epoch_tick def_complete_ever last_complete re_settles re_settle_note
	local -A prev_md5=() prev_size=()
	slug="$(gh repo view --json nameWithOwner --jq '.nameWithOwner')"
	t0="$(date +%s)"
	archive_seen=0
	list_prev=""
	ab_prev=""
	jobs_prev=""
	needle_unstable=0
	seen_def_state="no job list (metadata still lagging)"
	pending_miss=0
	miss_snap=""
	miss_epoch_tick=0
	def_complete_ever=0
	last_complete=0
	re_settles=0
	for tick in $(seq 1 "$CI_LOG_CHANNELS_TICKS_MAX"); do
		now="$(date +%s)"
		[ $((now - t0)) -lt "$CI_LOG_CHANNELS_BOUND_S" ] || break
		# --- channel 1 (definitive): failed-job list + per-job content-stability ---
		list_t="$(gh run view "$rid" --json jobs --jq '.jobs[] | select(.conclusion=="failure") | "\(.databaseId)\t\(.name)"' 2>/dev/null || true)"
		combined=""; ready_n=0; ready_b=0; all_md5=""
		if [ -n "$list_t" ]; then
			while IFS= read -r line; do
				[ -n "$line" ] || continue
				jid2="${line%%	*}"; name="${line#*	}"
				f="$SCRATCH_BASE/joblog-$rid-$jid2.txt"
				if gh api "repos/$slug/actions/jobs/$jid2/logs" > "$f" 2>/dev/null && [ -s "$f" ]; then
					b="$(wc -c < "$f")"
					m="$(md5sum < "$f" | awk '{print $1}')"
					combined+="$(cat "$f")
"
					all_md5+="${all_md5:+ }${jid2}==${m}"
					# READY ⇔ content-stable: identical size + md5 across two
					# consecutive fetches (availability alone is not readiness).
					if [ -n "${prev_md5[$jid2]:-}" ] && [ "${prev_md5[$jid2]}" = "$m" ] && [ "${prev_size[$jid2]:-}" = "$b" ]; then
						ready_n=$((ready_n + 1)); ready_b=$((ready_b + b))
					fi
					prev_md5[$jid2]="$m"; prev_size[$jid2]="$b"
					rm -f "$f"
				fi
			done <<< "$list_t"
		fi
		total_j="$(printf '%s' "$list_t" | grep -c $'[^[:space:]]' || true)"
		complete=0
		[ -n "$list_t" ] && [ "$list_t" = "$list_prev" ] && [ "$ready_n" -eq "$total_j" ] && [ "$ready_n" -gt 0 ] && complete=1
		last_complete=$complete
		[ "$complete" -eq 1 ] && def_complete_ever=1
		if [ -n "$list_t" ]; then
			seen_def_state="last state: ${ready_n}/${total_j} logs content-stable (${ready_b} B), list stable: $([ "$list_t" = "$list_prev" ] && echo yes || echo no)"
		fi
		cnote "tick $(printf '%02d' "$tick"): jobs-api definitive — failed jobs listed: ${total_j}, logs content-stable: ${ready_n}/${total_j} (${ready_b} B), list stable: $([ "$list_t" = "$list_prev" ] && [ -n "$list_t" ] && echo yes || echo no)"
		if [ "$complete" -eq 1 ]; then
			# HIT: final by the direction argument (settlement converges; a
			# logged needle line is never un-logged) — the archive is never
			# consulted.
			if printf '%s' "$combined" | grep -qiF -- "$needle"; then
				cnote "VERDICT: needle '$needle' FOUND via the definitive jobs-api channel (content-stable complete stream: ${ready_n} failed jobs, ${ready_b} B, tick ${tick}) — archive channel not consulted"
				printf '%s' "$combined"; return 0
			fi
			# MISS: recorded, never decided (round 4). A same-size settlement
			# replace may still be in flight — round 3's single confirmation
			# tick was proven insufficient live. The epoch takes effect at
			# the window end only if this content holds stable-and-absent
			# the whole way; any re-settlement re-opens it.
			if [ "$pending_miss" -eq 0 ] || [ "$all_md5" != "$miss_snap" ]; then
				if [ "$pending_miss" -eq 1 ]; then
					re_settles=$((re_settles + 1))
					cnote "definitive: content RE-SETTLED (complete ticks show changed size/md5 since the tick-${miss_epoch_tick} epoch — the slow-settlement same-size-replace class, observed live at tick ${tick}) — the miss is RE-OPENED: the new content must re-stabilize; it may settle INTO the needle (a hit is final) or into a new needle-absent epoch"
				fi
				pending_miss=1; miss_snap="$all_md5"; miss_epoch_tick=$tick
				cnote "definitive: miss RECORDED, not decided (content-stable complete stream holds NO '$needle', tick ${tick}) — a same-size settlement replace may still be in flight (the round-2/3 class, proven live to outrun a single confirmation tick): the epoch (from tick ${tick}) takes effect only at the window end if this content holds stable-and-absent the whole way"
			else
				cnote "definitive: miss PERSISTING (epoch since tick ${miss_epoch_tick}; content unchanged, needle absent, tick ${tick}) — it holds to the window end"
			fi
		fi
		list_prev="$list_t"
		# --- channel 2 (fallback): sampled ONLY while the definitive has never been complete ---
		if [ "$def_complete_ever" -eq 0 ]; then
			out="$(gh run view "$rid" --log 2>/dev/null || true)"
			if [ -n "$out" ]; then
				archive_seen=1
				ab="$(wc -c <<< "$out")"
				jobs_ab="$(printf '%s\n' "$out" | awk -F'\t' 'NR > 1 {print $1}' | sort -u | tr '\n' ' ')"
				if printf '%s' "$out" | grep -qiF -- "$needle"; then
					# STABILITY GATE: a needle in a still-growing archive is a
					# PARTIAL union (a late job's lines are still trickling in)
					# — it is recorded, never a verdict (the multi-needle
					# consumers grep the returned stream and would miss the
					# late job).
					if [ -n "$ab_prev" ] && [ "$ab" = "$ab_prev" ] && [ "$jobs_ab" = "$jobs_prev" ]; then
						cnote "VERDICT: needle '$needle' FOUND via the archive fallback (definitive channel never produced a complete stream in the window; ${seen_def_state}; the archive stabilized at ${ab} B, jobs: ${jobs_ab}, tick ${tick}, unchanged across 2 observations) — success attributed NAMED to the FALLBACK channel"
						printf '%s' "$out"; return 0
					fi
					needle_unstable=1
					cnote "archive fallback — needle '$needle' PRESENT but the archive is still propagating (${ab} B vs prev ${ab_prev:-n/a}; job set changing) — a partial union is no verdict; waiting for stability (tick ${tick})"
				elif [ -n "$ab_prev" ] && [ "$ab" = "$ab_prev" ] && [ "$jobs_ab" = "$jobs_prev" ]; then
					cnote "archive fallback — STABLE at ${ab} B (jobs: ${jobs_ab}; unchanged across 2 observations, tick ${tick}) but needle '$needle' ABSENT"
				else
					cnote "archive fallback — non-empty (${ab} B, jobs: ${jobs_ab}; needle '$needle' ABSENT, tick ${tick}) — the 1.4/1.5 lag class: job-by-job propagation"
				fi
				ab_prev="$ab"; jobs_prev="$jobs_ab"
			else
				cnote "archive fallback — still empty (tick ${tick})"
			fi
		else
			cnote "tick $(printf '%02d' "$tick"): archive fallback — NOT sampled (the definitive jobs-api channel is complete and authoritative: the archive can never override a complete definitive stream — a contradictory archive is unreachable, not merely deferred)"
		fi
		sleep "$CI_LOG_CHANNELS_TICK_S"
	done
	now="$(date +%s)"
	if [ "$pending_miss" -eq 1 ] && [ "$last_complete" -eq 1 ] && [ "$all_md5" = "$miss_snap" ]; then
		# WINDOW-END MISS — the only miss verdict: the full named window
		# elapsed with the (last) epoch's content stable-and-absent to the
		# end, so the race had every chance the bound buys and the log
		# nevertheless never named the needle.
		re_settle_note=""
		[ "$re_settles" -gt 0 ] && re_settle_note="; the content RE-SETTLED ${re_settles}x mid-window and every re-stabilized epoch still held the needle absent"
		cnote "VERDICT: DEFINITIVE WINDOW-END MISS — the jobs-api complete stream held the SAME content (size + md5) on every complete observation from tick ${miss_epoch_tick} to the window end ($((now - t0)) s elapsed, bound ${CI_LOG_CHANNELS_BOUND_S} s; ${ready_n}/${total_j} logs, ${ready_b} B) and holds NO '$needle'${re_settle_note} — the CI log itself never named it, to the reach of the named bound: a real CI/harness defect, not a propagation race (recorded residual: a settlement tail longer than the bound cannot be excluded; rerun the definitive fetch by hand as the counter-procedure: gh api repos/$slug/actions/jobs/<failed-jid>/logs)"
		return 1
	fi
	if [ "$needle_unstable" -eq 1 ]; then
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: '$needle' was observed in a still-propagating archive but NEVER in a STABLE one — job-by-job propagation outran the bound (the 1.5-recorded slow-GitHub-day class, or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	elif [ "$archive_seen" -eq 1 ]; then
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: non-empty at a prior tick but NO '$needle' in any observation — the 1.5-recorded slow-GitHub-day lag class (or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	else
		cnote "VERDICT: BOTH CHANNELS EXHAUSTED over the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) — definitive jobs-api: ${seen_def_state}; archive fallback: NEVER non-empty — the 1.5-recorded slow-GitHub-day lag class (or a log-storage outage); rerun the definitive fetch by hand: gh api repos/$slug/actions/jobs/<failed-jid>/logs"
	fi
	return 1
}
