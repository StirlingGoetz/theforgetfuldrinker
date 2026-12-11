#!/usr/bin/env bash
# Repository prose language gate (2026-12-10 founder rule) — every tracked
# text file and repository path must be English-only: Han, Hiragana, Katakana
# and Hangul characters fail with a named VIOLATION: naming the file, line and
# codepoint. CJK punctuation and the designed U+FF0B fullwidth plus log glyph
# are NOT judged (they are punctuation/typography, not language drift).
#
# The five intentional Unicode fixtures are the sole allowlist, and it fails
# closed: a missing or stale entry is itself a violation. The meta fidelity
# class, the domain trim case, the hash-bound R1 preservation fixture and the
# two non-Latin strings-gate negatives stay byte-untouched for their proofs.
#
# Usage:
#   check-english-only-prose.sh [REPO_ROOT]
#       Main scan over the tracked publishable corpus (git ls-files; a
#       non-git scratch root falls back to a filesystem walk for fixtures).
#   check-english-only-prose.sh --selftest
#       Closed twelve-case detector/allowlist/vacuity selftest, printing a
#       positive `checked=12` counter.
#   check-english-only-prose.sh --plant prose|path|allowlist
#       Planted-violation arms: each FAILS non-zero with a named VIOLATION:
#       naming the planted offender (the prose arm proves all four scripts).
#
# NO workflow registration (owner-approved Actions pause preserved); auto-picked
# by the integration wrapper's check-*.sh glob.
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-english-only-prose.mjs" "$@"
