#!/usr/bin/env bash
# Prepared public website gate — local static structure, link/asset, prohibited-resource,
# privacy-parity and hosting-disclosure verification. Plain Node built-ins only.
#
# Usage:
#   check-public-website.sh [REPO_ROOT]
#   check-public-website.sh --selftest
#   check-public-website.sh --plant broken-link|directory-link|broken-anchor|tracking|missing-disclosure|policy-drift
set -uo pipefail
GATE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec node "$GATE_DIR/lib/check-public-website.mjs" "$@"
