#!/usr/bin/env bash
# Story 2.6 (D-26-1) — cold-start development-evidence / release-qualification gate.
# Contract pinned at scripts/tests/test-check-cold-start-budget.sh + test-design-story-2-6.md §B:
#   check-cold-start-budget [root]             validates development evidence; diagnostic is PENDING
#   check-cold-start-budget --release [root]   requires representative ARM evidence below 2000 ms
#   check-cold-start-budget --selftest          anti-rot for strict, pending, and release verdicts
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LIB="$GATE_DIR/lib/check-cold-start-budget.mjs"
if [ ! -f "$LIB" ]; then
	echo "check-cold-start-budget: RED — its lib $LIB is missing (the harness half of D-26-1 landed incomplete; named, never a silent pass)" >&2
	exit 2
fi
exec node "$LIB" "$@"
