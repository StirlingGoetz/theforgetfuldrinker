# Sourced by scripts/tests/test-ci-behavior.sh. The live CI probes use this
# helper to prove one exact failed job and step, then obtain one named log
# diagnostic without coupling readiness to unrelated failed jobs.

CI_LOG_CHANNELS_BOUND_S="${CI_LOG_CHANNELS_BOUND_S:-360}"
CI_LOG_CHANNELS_TICK_S="${CI_LOG_CHANNELS_TICK_S:-15}"
CI_LOG_CHANNELS_TICKS_MAX=$(( (CI_LOG_CHANNELS_BOUND_S + CI_LOG_CHANNELS_TICK_S - 1) / CI_LOG_CHANNELS_TICK_S ))

cnote() { printf '%s\n' ".. channel: $*" >&2; }

# fetch_log_needle <run-id> <exact-job-name> <exact-step-name> <needle>
#
# Metadata is authoritative for execution: the selected job and step must both
# have conclusion=failure before any log can satisfy the probe. Channel 1 polls
# only that job's per-job log and filters it to the exact failed step. A
# byte+md5-stable target-job stream is definitive;
# a stable hit is final, while a stable miss is held to the full named bound to
# cover GitHub's observed same-size settlement replacement.
#
# Channel 2 is a bounded storage-lag fallback. It is sampled only until channel
# 1 first becomes stable and only after target job/step failure is established.
# `gh run view --log` returns the run archive, so the helper filters it to lines
# whose first tab-separated field is the exact target job. Stability and needle
# matching are computed on that filtered stream; another failed job can neither
# delay nor satisfy this probe.
fetch_log_needle() {
	local rid="$1" target_job="$2" target_step="$3" needle="$4"
	local t0 now tick metadata line jid name conclusion step_states matches
	local target_jid target_conclusion target_steps target_verified target_step_state
	local job_file bytes digest raw_stream stream complete prev_jid prev_bytes prev_digest
	local definitive_ever_complete last_complete pending_miss miss_digest miss_tick
	local archive archive_target archive_bytes archive_digest prev_archive_bytes prev_archive_digest
	local archive_seen archive_unstable seen_definitive target_metadata_seen

	if [ -z "$needle" ]; then
		cnote "VERDICT: empty diagnostic needle refused for target '$target_job' / '$target_step'"
		return 2
	fi
	t0="$(date +%s)"
	prev_jid=""; prev_bytes=""; prev_digest=""
	prev_archive_bytes=""; prev_archive_digest=""
	definitive_ever_complete=0; last_complete=0
	pending_miss=0; miss_digest=""; miss_tick=0
	archive_seen=0; archive_unstable=0; target_metadata_seen=0
	seen_definitive="target job metadata not yet visible"

	for tick in $(seq 1 "$CI_LOG_CHANNELS_TICKS_MAX"); do
		now="$(date +%s)"
		[ $((now - t0)) -lt "$CI_LOG_CHANNELS_BOUND_S" ] || break

		metadata="$(gh run view "$rid" --json jobs --jq '.jobs[] | [.databaseId, .name, .conclusion, ([.steps[]? | "\(.name)=\(.conclusion)"] | join("||"))] | @tsv' 2>/dev/null || true)"
		matches=0; target_jid=""; target_conclusion=""; target_steps=""
		while IFS=$'\t' read -r jid name conclusion step_states; do
			[ "$name" = "$target_job" ] || continue
			matches=$((matches + 1))
			target_jid="$jid"; target_conclusion="$conclusion"; target_steps="$step_states"
		done <<< "$metadata"

		if [ "$matches" -gt 1 ]; then
			cnote "VERDICT: target job '$target_job' is ambiguous ($matches exact-name matches) in run $rid; refusing unrelated evidence"
			return 1
		fi

		target_verified=0
		if [ "$matches" -eq 1 ]; then
			target_metadata_seen=1
			if [ -z "$target_conclusion" ] || [ "$target_conclusion" = "null" ]; then
				seen_definitive="target job metadata visible but conclusion still pending"
			elif [ "$target_conclusion" != "failure" ]; then
				cnote "VERDICT: target job '$target_job' did not fail (conclusion='${target_conclusion:-unset}') in run $rid; intended step '$target_step' is not proven"
				return 1
			else
				target_step_state=""
				while IFS= read -r line; do
					case "$line" in
						"$target_step="*) target_step_state="${line#"$target_step="}" ;;
					esac
				done <<< "${target_steps//||/$'\n'}"
				if [ -z "$target_step_state" ] || [ "$target_step_state" = "null" ]; then
					seen_definitive="target job failed but intended step metadata still pending"
				elif [ "$target_step_state" != "failure" ]; then
					cnote "VERDICT: target job '$target_job' failed, but intended step '$target_step' did not execute and fail (conclusion='$target_step_state'); observed steps: ${target_steps:-none}"
					return 1
				else
					target_verified=1
				fi
			fi
		fi

		complete=0; raw_stream=""; stream=""; bytes=0; digest=""
		if [ "$target_verified" -eq 1 ]; then
			job_file="$SCRATCH_BASE/joblog-$rid-$target_jid.txt"
			if gh run view "$rid" --job "$target_jid" --log > "$job_file" 2>/dev/null && [ -s "$job_file" ]; then
				raw_stream="$(cat "$job_file")"
				stream="$(printf '%s\n' "$raw_stream" | awk -F'\t' -v job="$target_job" -v step="$target_step" '$1 == job && $2 == step')"
				bytes="$(wc -c < "$job_file")"
				digest="$(md5sum < "$job_file" | awk '{print $1}')"
				if [ -n "$stream" ] && [ "$target_jid" = "$prev_jid" ] && [ "$bytes" = "$prev_bytes" ] && [ "$digest" = "$prev_digest" ]; then
					complete=1
				fi
				if [ -n "$stream" ]; then
					prev_jid="$target_jid"; prev_bytes="$bytes"; prev_digest="$digest"
				else
					prev_jid=""; prev_bytes=""; prev_digest=""
				fi
				rm -f "$job_file"
				seen_definitive="target job $target_jid fetched (${bytes} B), exact-step slice=$([ -n "$stream" ] && echo present || echo pending), content-stable=$([ "$complete" -eq 1 ] && echo yes || echo no)"
			else
				prev_jid=""; prev_bytes=""; prev_digest=""
				seen_definitive="target job $target_jid log unavailable"
				rm -f "$job_file"
			fi
		else
			prev_jid=""; prev_bytes=""; prev_digest=""
		fi

		last_complete="$complete"
		cnote "tick $(printf '%02d' "$tick"): target '$target_job' / '$target_step' metadata=$([ "$target_verified" -eq 1 ] && echo failed+failed || echo pending); per-job log ${seen_definitive}"
		if [ "$complete" -eq 1 ]; then
			definitive_ever_complete=1
			if printf '%s' "$stream" | grep -qiF -- "$needle"; then
				cnote "VERDICT: needle '$needle' FOUND in exact target job '$target_job' and step '$target_step' via definitive per-job log channel (${bytes} B, tick $tick); archive fallback not consulted"
				printf '%s' "$stream"
				return 0
			fi
			if [ "$pending_miss" -eq 0 ] || [ "$digest" != "$miss_digest" ]; then
				pending_miss=1; miss_digest="$digest"; miss_tick="$tick"
				cnote "definitive target-job miss RECORDED at tick $tick, not decided; content must remain stable and absent through the named bound"
			else
				cnote "definitive target-job miss PERSISTING from tick $miss_tick through tick $tick"
			fi
		fi

		if [ "$target_verified" -eq 1 ] && [ "$definitive_ever_complete" -eq 0 ]; then
			archive="$(gh run view "$rid" --log 2>/dev/null || true)"
			archive_target="$(printf '%s\n' "$archive" | awk -F'\t' -v job="$target_job" -v step="$target_step" '$1 == job && $2 == step')"
			if [ -n "$archive_target" ]; then
				archive_seen=1
				archive_bytes="$(wc -c <<< "$archive_target")"
				archive_digest="$(md5sum <<< "$archive_target" | awk '{print $1}')"
				if printf '%s' "$archive_target" | grep -qiF -- "$needle"; then
					if [ -n "$prev_archive_digest" ] && [ "$archive_bytes" = "$prev_archive_bytes" ] && [ "$archive_digest" = "$prev_archive_digest" ]; then
						cnote "VERDICT: needle '$needle' FOUND in exact target job '$target_job' via stable archive fallback (${archive_bytes} B, tick $tick); definitive state: $seen_definitive"
						printf '%s' "$archive_target"
						return 0
					fi
					archive_unstable=1
					cnote "archive fallback target slice contains '$needle' but is not yet content-stable (${archive_bytes} B, tick $tick)"
				else
					cnote "archive fallback target slice available without '$needle' (${archive_bytes} B, tick $tick)"
				fi
				prev_archive_bytes="$archive_bytes"; prev_archive_digest="$archive_digest"
			else
				prev_archive_bytes=""; prev_archive_digest=""
				cnote "archive fallback has no lines for exact target job '$target_job' (tick $tick)"
			fi
		elif [ "$definitive_ever_complete" -eq 1 ]; then
			cnote "tick $(printf '%02d' "$tick"): archive fallback NOT sampled after definitive target-job completion"
		else
			cnote "archive fallback NOT sampled until exact target job/step failure metadata is visible"
		fi

		sleep "$CI_LOG_CHANNELS_TICK_S"
	done

	now="$(date +%s)"
	if [ "$pending_miss" -eq 1 ] && [ "$last_complete" -eq 1 ] && [ "$digest" = "$miss_digest" ]; then
		cnote "VERDICT: DEFINITIVE TARGET-JOB WINDOW-END MISS — exact job '$target_job', failed step '$target_step', stable stream from tick $miss_tick through the $((now - t0)) s window (bound ${CI_LOG_CHANNELS_BOUND_S} s) never named '$needle'"
		return 1
	fi
	if [ "$target_metadata_seen" -eq 0 ]; then
		cnote "VERDICT: TARGET JOB EXHAUSTED — exact job '$target_job' never appeared in run $rid within bound ${CI_LOG_CHANNELS_BOUND_S} s"
	elif [ "$archive_unstable" -eq 1 ]; then
		cnote "VERDICT: TARGET-JOB CHANNELS EXHAUSTED — per-job log: $seen_definitive; archive target slice observed '$needle' only while unsettled within bound ${CI_LOG_CHANNELS_BOUND_S} s"
	elif [ "$archive_seen" -eq 1 ]; then
		cnote "VERDICT: TARGET-JOB CHANNELS EXHAUSTED — per-job log: $seen_definitive; stable/available archive slices for '$target_job' never named '$needle' within bound ${CI_LOG_CHANNELS_BOUND_S} s"
	else
		cnote "VERDICT: TARGET-JOB CHANNELS EXHAUSTED — per-job log: $seen_definitive; archive never exposed exact target job '$target_job' within bound ${CI_LOG_CHANNELS_BOUND_S} s"
	fi
	return 1
}
