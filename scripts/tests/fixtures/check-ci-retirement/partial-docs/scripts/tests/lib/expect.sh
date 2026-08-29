#!/usr/bin/env bash
# Shared ATDD expectation helpers — Story 1.2. Sourced (not executed) by test scripts.
# Provides: note, gate_exists, expect_pass, expect_fail_named, summarize.
# Tests accumulate failures so a red run reports every failing arm at once.

FAILURES=()

note() { echo ".. $*"; }

GATE_MISSING=0

gate_exists() { # <gate-path>
  [ -x "$1" ] || { GATE_MISSING=1; FAILURES+=("gate missing or not executable: $1"); return 1; }
  return 0
}

expect_pass() { # <gate> <target-root> <label>
  local gate="$1" target="$2" label="$3" out rc
  [ "$GATE_MISSING" = 1 ] && return
  gate_exists "$gate" || return
  if out="$(bash "$gate" "$target" 2>&1)"; then rc=0; else rc=$?; fi
  if [ "$rc" -ne 0 ]; then
    FAILURES+=("$label: expected PASS, got rc=$rc: $(printf '%s' "$out" | head -3)")
  fi
}

expect_fail_named() { # <gate> <target-root> <needle> <label>
  local gate="$1" target="$2" needle="$3" label="$4" out rc
  [ "$GATE_MISSING" = 1 ] && return
  gate_exists "$gate" || return
  if out="$(bash "$gate" "$target" 2>&1)"; then rc=0; else rc=$?; fi
  if [ "$rc" -eq 0 ]; then
    FAILURES+=("$label: expected FAIL but gate PASSED — planted offender '$needle' not caught")
    return
  fi
  printf '%s' "$out" | grep -qF -- "$needle" || FAILURES+=("$label: failure output does not name '$needle'")
}

summarize() { # <test-name>
  local name="$1"
  if [ "${#FAILURES[@]}" -ne 0 ]; then
    printf 'FAIL [%s]:\n' "$name" >&2
    printf '  - %s\n' "${FAILURES[@]}" >&2
    exit 1
  fi
  echo "PASS [$name]"
}
