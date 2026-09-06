#!/usr/bin/env bash
# Token-efficiency filter for dev-loop test output. Sourced, not executed.
#
# run_capped <label> -- <cmd...>
#   success: prints one line  "PASS [<label>]"      (VERBOSE=1 streams full log)
#   failure: prints, to stderr, a capped digest of  failing test names,
#            expected-vs-received lines, and the last ${TAIL_LINES:-35} lines;
#            preserves the wrapped command's exit code.
TAIL_LINES="${TAIL_LINES:-35}"       # 30–40-line trace window per repo protocol
MAX_NAME_LINES="${MAX_NAME_LINES:-20}"
MAX_DIFF_LINES="${MAX_DIFF_LINES:-30}"

_kf_cap() { awk -v n="$1" 'NR <= n'; } # prints first n lines; never SIGPIPEs upstream

_kf_digest() { # <logfile>
  local log="$1"
  echo "---- failing tests ----"
  grep -aE '^not ok |^FAIL |^FAIL\[|✖|✗|AssertionError|failing' "$log" | _kf_cap "$MAX_NAME_LINES"
  echo "---- expected vs received ----"
  grep -aiE 'expected|actual|received|assertion' "$log" | grep -avE '^not ok |^# ' | _kf_cap "$MAX_DIFF_LINES"
  echo "---- tail (last ${TAIL_LINES} lines) ----"
  tail -n "$TAIL_LINES" "$log"
}

kf_passthrough_counters() { # <logfile> — keep run counts vacuity-visible on green
	  awk '
	    {
	      line = $0
	      sub(/\r$/, "", line)
	      key = "__bare__"
	      payload = line
	      if (match(line, /^[^[:space:]]+:test(:render)?:[[:space:]]*/)) {
	        key = substr(line, 1, RLENGTH)
	        payload = substr(line, RLENGTH + 1)
	      }
	      if (payload ~ /^(ℹ|#) tests [0-9]+$/) {
	        split(payload, fields, /[[:space:]]+/)
	        totals[key] = fields[3]
	      } else if (payload ~ /^(ℹ|#) pass [0-9]+$/) {
	        split(payload, fields, /[[:space:]]+/)
	        passes[key] = fields[3]
	      } else if (payload ~ /^(ℹ|#) fail [0-9]+$/) {
	        split(payload, fields, /[[:space:]]+/)
	        failures[key] = fields[3]
	      }
	    }
    END {
	      for (key in totals) {
	        total += totals[key]
	        passed += passes[key]
	        failed += failures[key]
	      }
	      if (total > 0) printf "Spec Tests: %d total, %d passed, %d failed\n", total, passed, failed
    }
  ' "$1"
	  grep -aE '(^|: )[[:space:]]*(>>> |Tasks:|Cached:|Time:|(ℹ|#) (tests|suites|pass|fail|cancelled|skipped|todo|duration)|[0-9]+ (tests|suites|pass|fail|todo|duration)|Tests:|Test Suites:)' "$1" | _kf_cap 20 || true
	  grep -aE '(selected-arms=[1-9][0-9]*|attempted=[1-9][0-9]* failed=[0-9]+|arms-attempted=[1-9][0-9]* arms-failed=[0-9]+|COLD_START_TO_INTERACTIVE_MS=[0-9]+)' "$1" | _kf_cap 20 || true
}

kf_validate_positive_execution() { # <logfile> — authoritative runner + Turbo non-vacuity
	awk '
		{
			line = $0
			sub(/\r$/, "", line)
			payload = line
			if (match(line, /^[^[:space:]]+:test(:render)?:[[:space:]]*/)) {
				payload = substr(line, RLENGTH + 1)
			}
			if (line ~ /Tasks:[[:space:]]+[1-9][0-9]* successful,[[:space:]]+[1-9][0-9]* total/) turbo = 1
			if (payload ~ /^(ℹ|#) tests [1-9][0-9]*$/) nodeTests = 1
			if (payload ~ /^Tests:.*[1-9][0-9]* total$/) jestTests = 1
			if (payload ~ /^Test Suites:.*[1-9][0-9]* total$/) jestSuites = 1
		}
		END {
			failed = 0
			if (!turbo) {
				print "non-vacuity: missing positive Turbo task totals" > "/dev/stderr"
				failed = 1
			}
			if (!(nodeTests || (jestTests && jestSuites))) {
				print "non-vacuity: missing positive authoritative child test/suite totals" > "/dev/stderr"
				failed = 1
			}
			exit failed
		}
	' "$1"
}

run_capped() { # <label> -- <cmd...>
  local label="$1"; shift
  [ "${1:-}" = "--" ] && shift
  local log rc
  log="$(mktemp)" || return 98
  if "$@" >"$log" 2>&1; then rc=0; else rc=$?; fi
  if [ "$rc" -eq 0 ] && [ "${KF_REQUIRE_POSITIVE_EXECUTION:-0}" = "1" ]; then
	local validation
	if ! validation="$(kf_validate_positive_execution "$log" 2>&1)"; then
	  printf '%s\n' "$validation" >>"$log"
	  rc=97
	fi
  fi
  if [ "$rc" -eq 0 ]; then
    if [ "${VERBOSE:-0}" = "1" ]; then cat "$log"; else echo "PASS [$label]"; kf_passthrough_counters "$log"; fi
  else
    echo "FAIL [$label] (exit=$rc), truncated digest:" >&2
    _kf_digest "$log" >&2
    kf_passthrough_counters "$log" >&2
  fi
  rm -f "$log"
  return "$rc"
}
