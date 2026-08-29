#!/usr/bin/env bash
# Story 2.6 (D-26-1) — PR-gated STATIC cold-start budget gate (thin wrapper; logic in lib/).
# Contract pinned at scripts/tests/test-check-cold-start-budget.sh + test-design-story-2-6.md §B:
#   check-cold-start-budget [root]    root defaults to the repo root (check-all passes it explicitly)
#     budget 2000 ms STRICT less-than; record ≥ budget ⇒ VIOLATION naming target+measured+budget;
#     empty/missing baseline or a record without its baseline row ⇒ NON-ZERO naming the vacuity.
#   check-cold-start-budget --selftest — planted-drift pair MUST bite AND legal pair passes (anti-rot).
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB="$GATE_DIR/lib/check-cold-start-budget.mjs"
if [ ! -f "$LIB" ]; then
	echo "check-cold-start-budget: RED — its lib $LIB is missing (the harness half of D-26-1 landed incomplete; named, never a silent pass)" >&2
	exit 2
fi
exec node "$LIB" "$@"
