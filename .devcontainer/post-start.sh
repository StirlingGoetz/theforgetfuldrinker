#!/usr/bin/env bash
# Start the project 015 T3 environment without blocking unrelated VS Code work.
set -euo pipefail

readonly MANAGER="/workspace/.devcontainer/t3-server.sh"
if [[ ! -x "${MANAGER}" ]]; then
  printf '%s\n' 'post-start: T3 manager is missing or not executable.' >&2
  exit 1
fi

if ! "${MANAGER}" start; then
  printf '%s\n' 'post-start: T3 did not start; inspect the owner-only manager log.' >&2
  exit 1
fi
printf '%s\n' 'post-start: project 015 T3 server is ready.'
