#!/usr/bin/env bash
# Resolve the single authoritative workflow-definition directory. During the
# owner-approved Actions pause, definitions remain testable but must live outside
# .github/workflows so GitHub cannot execute them.
workflow_definitions_dir() {
  local root="$1"
  local active="$root/.github/workflows"
  local disabled="$root/.github/workflows-disabled"

  if [ -d "$disabled" ]; then
    if [ -d "$active" ] && find "$active" -maxdepth 1 -type f \( -name '*.yml' -o -name '*.yaml' \) -print -quit | grep -q .; then
      printf 'mixed active and disabled workflow definitions\n' >&2
      return 1
    fi
    printf '.github/workflows-disabled\n'
    return 0
  fi

  printf '.github/workflows\n'
}
