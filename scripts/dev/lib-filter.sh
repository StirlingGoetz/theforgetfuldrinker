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
  grep -aE '^[[:space:]]*(>>> |Tasks:|Cached:|Time:|# (tests|suites|pass|fail|cancelled|skipped|todo|duration)|. (tests|suites|pass|fail|todo|duration)|Tests:|Test Suites:)' "$1" | _kf_cap 12 || true
}

run_capped() { # <label> -- <cmd...>
  local label="$1"; shift
  [ "${1:-}" = "--" ] && shift
  local log rc
  log="$(mktemp)" || return 98
  if "$@" >"$log" 2>&1; then rc=0; else rc=$?; fi
  if [ "$rc" -eq 0 ]; then
    if [ "${VERBOSE:-0}" = "1" ]; then cat "$log"; else echo "PASS [$label]"; kf_passthrough_counters "$log"; fi
  else
    echo "FAIL [$label] (exit=$rc), truncated digest:" >&2
    _kf_digest "$log" >&2
  fi
  rm -f "$log"
  return "$rc"
}
