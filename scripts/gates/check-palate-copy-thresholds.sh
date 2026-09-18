#!/usr/bin/env bash
# Story 5.2 GATE-1 copy gate (FR-30 threshold policy; AC1 And) — the palate
# copy surface may never carry the number 3, and only the whitelisted
# threshold cell (the sharpening line) may mention 10. Unicode digit-token
# semantics per the check-externalized-strings.mjs mechanics (the judged unit
# is the whole digit token, never the digit character). Palate-scoped gate on
# the dedicated-gate mechanics decision — the repo-wide externalized-strings
# gate stays unmodified and whitelist-free.
#
# Usage:
#   check-palate-copy-thresholds.sh [REPO_ROOT]
#       Main scan: the strings-table cells + the user-facing inline copy
#       channels over production app sources + packages/ui-native/src (never
#       test files). Fails closed while the whitelisted key does not exist.
#   check-palate-copy-thresholds.sh --selftest
#       Closed eight-case judge/parser/whitelist/vacuity selftest, printing a
#       positive `checked=8` counter.
#   check-palate-copy-thresholds.sh --plant 3|10
#       Planted-violation arm: a scratch copy table with the whitelisted cell
#       PLUS the planted violating cell must FAIL with a named VIOLATION:
#       (the arm itself exits non-zero — the GATE-1 red demonstration).
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-palate-copy-thresholds.mjs" "$@"
