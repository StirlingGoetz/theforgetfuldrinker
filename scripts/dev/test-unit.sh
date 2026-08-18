#!/usr/bin/env bash
# Unit suite, token-capped. Runs each workspace package's `node --test` task via turbo.
# Fail-fast: turbo stops scheduling on the first failed task (--continue is NOT passed).
# Compact: --output-logs=errors-only suppresses passing-task logs; failures are digested
# to failing test names + expected/received lines + the final 35 lines.
# Optional turbo args pass through, e.g.: scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
cd "$REPO_ROOT"

run_capped "unit (node --test via turbo)" -- \
  pnpm exec turbo run test --output-logs=errors-only "$@"
