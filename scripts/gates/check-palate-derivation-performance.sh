#!/usr/bin/env bash
# Story 5.1 development-integrity benchmark gate (NFR-11: derivation < 100 ms at v1 volumes;
# FR-29). Headless pure computation over the 2.6 public fixture/judge surface — this lane is
# development-integrity evidence ONLY, never device/frame/diagnostic evidence; the Story 4.1
# retained receipts and RQ-4.1 machinery are untouched and never consumed here.
#
# Usage:
#   check-palate-derivation-performance.sh [REPO_ROOT]
#       Benchmark the production derivePalate over the censused 2.6 v1-volume corpus
#       (generateCatalogFixture, 512 rows) under the strict < 100 ms budget
#       (judgeDerivationBudget, STRICT less-than — exactly 100 ms is RED).
#   check-palate-derivation-performance.sh --selftest
#       Closed six-case judge-semantics selftest (0 and < 100 pass; exactly 100, > 100,
#       negative, and NaN all fail closed), printing a positive `checked=6` counter.
#   check-palate-derivation-performance.sh --derivation <module.mjs> [REPO_ROOT]
#       Planted-regression arm: benchmark the derivation module at <path> instead of the
#       production engine — a deliberately slow derivation must FAIL with a named VIOLATION.
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-palate-derivation-performance.mjs" "$@"
