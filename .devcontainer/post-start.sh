#!/usr/bin/env bash
# Verify loop prerequisites, then start the project 015 T3 environment.
set -euo pipefail

case "${1:-}" in
  --foreground) /usr/bin/bash /workspace/.devcontainer/post-create.sh --runtime-init ;;
  "") ;;
  *) printf 'Unknown post-start argument: %s\n' "$1" >&2; exit 2 ;;
esac

# Read-only and best effort: never install, repair ownership or alter Git trust.
# The canonical workspace survives rebuilds; this does not qualify native agents.
if ! (cd /workspace && node scripts/implementation-loop-preflight.mjs --executor post-rebuild --json); then
  printf '%s\n' 'post-start: implementation loop is not ready; inspect the checks before product work.' >&2
fi

readonly MANAGER="/workspace/.devcontainer/t3-server.sh"
if [[ ! -x "${MANAGER}" ]]; then
  printf '%s\n' 'post-start: T3 manager is missing or not executable.' >&2
  exit 1
fi

if [[ "${1:-}" == --foreground ]]; then
  exec "${MANAGER}" serve
fi

if ! "${MANAGER}" start; then
  printf '%s\n' 'post-start: T3 did not start; inspect the owner-only manager log.' >&2
  exit 1
fi
printf '%s\n' 'post-start: project 015 T3 server is ready.'
