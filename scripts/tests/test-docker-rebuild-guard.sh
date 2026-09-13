#!/usr/bin/env bash
# Focused host regression wrapper; optional live probes own disposable resources.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
args=()
if [ "${1:-}" = "--docker" ]; then args+=(--docker); fi
run_capped docker-rebuild-guard -- python3 -B "$REPO_ROOT/scripts/tests/docker-rebuild-guard.test.py" "${args[@]}"
