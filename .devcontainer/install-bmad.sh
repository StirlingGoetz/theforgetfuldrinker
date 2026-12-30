#!/usr/bin/env bash
# Restore shared native skills and project-local v7 runtime without npm or setup hooks.
set -euo pipefail
exec python3 -I -B "$(dirname "$0")/bmad-reviewed-payloads.py" "$@"
