#!/usr/bin/env bash
# Story 2.5 AC2 Then (D-25-6) — taxonomy version-integrity gate: any content change to a
# bundled data artifact under an UNCHANGED declared version is RED naming the artifact +
# its version; a declared version with no baseline row fails loudly naming the vacuity
# (never green). Stale rows for un-declared versions are legal history.
# Usage: check-taxonomy-version.sh [target-root | --selftest]
#   target root defaults to the repo root (scans apps/mobile/src/assets/data/);
#   --selftest runs the gate's OWN planted-drift pair + legal pair (anti-rot for the rot guard).
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$SCRIPT_DIR/lib/check-taxonomy-version.mjs" "$@"
