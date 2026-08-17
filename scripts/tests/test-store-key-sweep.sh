#!/usr/bin/env bash
# ATDD Story 2.3 — AC1 §H key-hygiene sweep harness (test-design-story-2-3.md
# contract pin-down §H; R-002). House convention: scripts/tests/test-*.sh
# auto-picked by scripts/check-all.sh (2.1/2.2 wiring lesson: documented in
# docs/ci-cd.md by DEV's inventory row — see apps/mobile/src/data/wiring-docs.test.ts).
#
# Arms:
#   A live-corpus sweep — contract for POST-DEV: apps/mobile/src/data/** +
#     apps/mobile/app/** scanned, channels 0/0, no key-shaped literals.
#     RED at ATDD: the data-layer corpus does not exist — the sweep machine
#     FAILS NAMING THE EMPTINESS (loop §3 no-false-green #2), and this arm
#     reports that named emptiness. It greens when DEV lands src/data/**.
#   B planted-needle proof (log × key) — §H planted fixture under
#     scripts/tests/fixtures/sweep-key-planted/live-corpus MUST fail the sweep
#     naming the planted needle (the sweep can fire — self-proof).
#   C planted-needle proof (export/backup × key) — same on channel (3).
#   D clean-corpus control — key-ish identifiers on non-channel lines must NOT
#     fire (channel false-positive discipline; a 0/0 that can't fire is worth
#     nothing without B/C). Step-6a hardening adds adjacency traps here
#     (string/comment paren bait, forward/reverse adjacency, non-channel
#     multi-line shapes) that must ALSO not fire under the span-scoped sweep.
#   E needle guards — planted needles are absent from harness source
#     (guard b) and unique to their single fixture file repo-wide.
#   F planted multiline-needle proof (log × key across a multi-line call) —
#     step-6a evasion-class expansion: the span-scoped sweep MUST fail NAMING
#     the multiline planted needle.
#   G planted multiline-needle proof (export/backup × key across a multi-line
#     call) — same on channel (3).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"

SWEEP="$REPO_ROOT/scripts/tests/lib/store-key-sweep.mjs"
FIX="$REPO_ROOT/scripts/tests/fixtures/sweep-key-planted"
TEST_NAME="AC1 key-hygiene sweep (§H) + planted-needle proof"

node_check() { command -v node >/dev/null 2>&1 || FAILURES+=("node runtime missing"); }
node_check

# --- Guard a: haystack (planted fixtures) present + non-empty --------------
for f in "$FIX/live-corpus/src/data/dirty-logger.ts" "$FIX/export-corpus/src/data/dirty-export.ts" "$FIX/clean-corpus/src/data/clean-data.ts" "$FIX/multiline-log-corpus/src/data/dirty-logger-multiline.ts" "$FIX/multiline-export-corpus/src/data/dirty-export-multiline.ts"; do
	[ -s "$f" ] || FAILURES+=("guard a: planted fixture missing/empty: $f")
done

# --- Needle discovery (never hardcoded here — guard b: needles absent from harness source) --
mapfile -t NEEDLES < <(grep -rhoE 'FIXT_PLANTED_KEY_NEEDLE_[a-z]+_[0-9a-f]+' "$FIX" | sort -u)
[ "${#NEEDLES[@]}" -eq 4 ] || FAILURES+=("planted fixture tree must carry EXACTLY 4 distinct needles (log, exp, mlog, mexp after step-6a expansion), found ${#NEEDLES[@]}")
LOG_NEEDLE="$(grep -hoE 'FIXT_PLANTED_KEY_NEEDLE_[a-z]+_[0-9a-f]+' "$FIX/live-corpus/src/data/dirty-logger.ts" | head -1)"
EXP_NEEDLE="$(grep -hoE 'FIXT_PLANTED_KEY_NEEDLE_[a-z]+_[0-9a-f]+' "$FIX/export-corpus/src/data/dirty-export.ts" | head -1)"
MLOG_NEEDLE="$(grep -hoE 'FIXT_PLANTED_KEY_NEEDLE_[a-z]+_[0-9a-f]+' "$FIX/multiline-log-corpus/src/data/dirty-logger-multiline.ts" | head -1)"
MEXP_NEEDLE="$(grep -hoE 'FIXT_PLANTED_KEY_NEEDLE_[a-z]+_[0-9a-f]+' "$FIX/multiline-export-corpus/src/data/dirty-export-multiline.ts" | head -1)"
[ -n "${LOG_NEEDLE:-}" ] || FAILURES+=("log-channel needle missing from planted fixture")
[ -n "${EXP_NEEDLE:-}" ] || FAILURES+=("export-channel needle missing from planted fixture")
[ -n "${MLOG_NEEDLE:-}" ] || FAILURES+=("multiline log-channel needle missing from planted fixture")
[ -n "${MEXP_NEEDLE:-}" ] || FAILURES+=("multiline export-channel needle missing from planted fixture")

# --- Guard b: needles absent from harness sources (self-match discipline) ----
for needle in "${NEEDLES[@]}"; do
	hits="$(grep -RcF -- "$needle" "$SWEEP" "$0" 2>/dev/null | awk -F: '{s+=$2} END {print s+0}')"
	[ "$hits" -eq 0 ] || FAILURES+=("guard b: needle '$needle' appears $hits time(s) in harness source (self-match hazard)")
done

# --- Needle uniqueness: confined to its single planted fixture inside the sweep
# universe. Two trees are OUTSIDE the guard universe by design:
#   - scripts/tests/fixtures/** — the planted-fixture allowance (guard counts exactly 1 there);
#   - _bmad-output/** — the evidence-record channel (ATDD checklist/telemetry quotes
#     the needles as narrative; it is never swept: the §H corpus is src/data + app).
# What MUST stay needle-free: every tree the sweep can ever scan (apps/, packages/)
# and every harness tree beside the fixture (scripts/gates, scripts/tests/lib,
# scripts/e2e). Harness-source freedom is guard b above; the additive check here
# confines the needle to its fixture across the swept universe.
for needle in "${NEEDLES[@]}"; do
	in_apps="$(grep -RlF --exclude-dir=node_modules -- "$needle" "$REPO_ROOT/apps" 2>/dev/null | wc -l)"
	in_pkgs="$(grep -RlF --exclude-dir=node_modules -- "$needle" "$REPO_ROOT/packages" 2>/dev/null | wc -l)"
	[ "$((in_apps + in_pkgs))" -eq 0 ] || FAILURES+=("guard: needle '$needle' leaked into the swept universe (apps=$in_apps packages=$in_pkgs) — must exist ONLY in its planted fixture")
	in_fixtures="$(grep -RlF -- "$needle" "$REPO_ROOT/scripts/tests/fixtures" 2>/dev/null | wc -l)"
	[ "$in_fixtures" -eq 1 ] || FAILURES+=("guard: needle '$needle' appears in $in_fixtures fixture files (must be confined to exactly one)")
	in_harness="$(grep -RlF -- "$needle" "$REPO_ROOT/scripts/gates" "$REPO_ROOT/scripts/tests/lib" "$REPO_ROOT/scripts/e2e" 2>/dev/null | wc -l)"
	[ "$in_harness" -eq 0 ] || FAILURES+=("guard: needle '$needle' appears in $in_harness harness tree files (self-match hazard)")
done

# --- Arm A: live corpus sweep (contract greens post-DEV; RED now naming emptiness) --
live_out="$(node "$SWEEP" --require-dir "$REPO_ROOT/apps/mobile/src/data" "$REPO_ROOT/apps/mobile/src/data" "$REPO_ROOT/apps/mobile/app" 2>&1)"
live_rc=$?
if [ "$live_rc" -ne 0 ]; then
	FAILURES+=("arm A live corpus sweep: $(
		printf '%s' "$live_out" | head -2
	) — expected RED until src/data/** lands (data-layer corpus emptiness is NAMED, never a pass)"
	)
fi
scanned="$(printf '%s' "$live_out" | grep -oE 'files scanned: [0-9]+' | head -1 || true)"
note "arm A: live sweep over apps/mobile/{src/data,app} — ${scanned:-no counter emitted}; rc=$live_rc"

# --- Arm B: planted needle (log × key) fires NAMED ----------------------------
expect_fail_named_run() { # <corpus-root> <needle> <label>
	local corpus="$1" needle="$2" label="$3" out rc
	out="$(node "$SWEEP" "$corpus" 2>&1)"
	rc=$?
	if [ "$rc" -eq 0 ]; then
		FAILURES+=("$label: expected FAIL but sweep PASSED — planted needle '$needle' not caught (sweep cannot fire?)"
		)
		return
	fi
	printf '%s' "$out" | grep -qF -- "$needle" || FAILURES+=("$label: sweep failure did not name planted needle '$needle'")
}
expect_fail_named_run "$FIX/live-corpus"  "${LOG_NEEDLE:-__none__}" "arm B planted log-channel needle"
expect_fail_named_run "$FIX/export-corpus" "${EXP_NEEDLE:-__none__}" "arm C planted export-channel needle"

# --- Arms F/G: planted MULTILINE needles fire NAMED (step-6a evasion classes) --
expect_fail_named_run "$FIX/multiline-log-corpus"    "${MLOG_NEEDLE:-__none__}" "arm F planted multiline log-channel needle"
expect_fail_named_run "$FIX/multiline-export-corpus" "${MEXP_NEEDLE:-__none__}" "arm G planted multiline export-channel needle"

# --- Arm D: clean-corpus control stays clean ---------------------------------
clean_out="$(node "$SWEEP" "$FIX/clean-corpus" 2>&1)"
clean_rc=$?
if [ "$clean_rc" -ne 0 ]; then
	FAILURES+=("arm D clean-corpus control flunked (channel false-positive inflation): $(printf '%s' "$clean_out" | head -2)")
fi
note "arm D counters: $(printf '%s' "$clean_out" | grep -oE 'files scanned: [0-9]+.*' | head -1)"

summarize "$TEST_NAME"
exit 0
