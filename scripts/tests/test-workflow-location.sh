#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"

scratch="$(mktemp -d)"
trap 'rm -rf -- "$scratch"' EXIT

mkdir -p "$scratch/active/.github/workflows"
touch "$scratch/active/.github/workflows/ci.yml"
[ "$(workflow_definitions_dir "$scratch/active")" = ".github/workflows" ]

mkdir -p "$scratch/disabled/.github/workflows-disabled"
touch "$scratch/disabled/.github/workflows-disabled/ci.yml"
[ "$(workflow_definitions_dir "$scratch/disabled")" = ".github/workflows-disabled" ]

mkdir -p "$scratch/mixed/.github/workflows" "$scratch/mixed/.github/workflows-disabled"
touch "$scratch/mixed/.github/workflows/ci.yml" "$scratch/mixed/.github/workflows-disabled/ci.yml"
if workflow_definitions_dir "$scratch/mixed" >/dev/null 2>&1; then
  echo "FAIL [workflow location]: mixed active and disabled definitions were accepted" >&2
  exit 1
fi

echo "PASS [workflow location]: active and disabled layouts resolve; mixed definitions fail closed"
