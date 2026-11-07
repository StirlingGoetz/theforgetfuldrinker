#!/usr/bin/env bash
# Story 5.5 zero-nag gate (NFR-2; AC And "a zero-nag gate test proves this
# prompt is the only proactive prompt in the product") — repo-wide structural
# check over production sources + packages/ui-native/src (never test/mock
# files): exactly ONE sanctioned proactive prompt (the Story 5.5 milestone
# suggestion site), the three user-initiated OS confirm surfaces (capture
# discard, detail destructive delete, edit discard) declared NON-PROMPTS,
# zero-match detectors over proactive-prompt API/copy classes, fail-closed on
# ambiguity and on a missing sanctioned surface.
#
# Usage:
#   check-zero-nag-prompts.sh [REPO_ROOT]
#       Main scan: fails closed while the sanctioned milestone surface does
#       not bind (the gate's own RED before implementation).
#   check-zero-nag-prompts.sh --selftest
#       Closed eight-case detector/registry/vacuity selftest, printing a
#       positive `checked=8` counter.
#   check-zero-nag-prompts.sh --plant review|badge|timer|copy|drop-sanctioned
#       Planted-violation arms: each FAILS non-zero with a named VIOLATION:
#       naming the planted offender and never the sanctioned surface (the
#       drop-sanctioned arm's offender IS the removed/renamed sanctioned
#       surface — the fail-closed whitelist violation).
#
# NO workflow registration (owner-approved Actions pause preserved); auto-picked
# by the integration wrapper's check-*.sh glob.
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-zero-nag-prompts.mjs" "$@"
