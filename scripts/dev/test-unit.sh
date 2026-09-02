#!/usr/bin/env bash
# Unit suite, token-capped. Runs workspace Node tests by default; `--render`
# dispatches the existing Jest/RNTL `test:render` Turbo task.
# Fail-fast: turbo stops scheduling on the first failed task (--continue is NOT passed).
# Compact: full task logs stay inside the capped wrapper so passing counters remain
# visible; failures are digested to names, expected/received lines, and the final 35 lines.
# Optional turbo args pass through, e.g.: scripts/dev/test-unit.sh --filter=@forgetfuldrinker/domain
# Render example: scripts/dev/test-unit.sh --render --filter=mobile
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
cd "$REPO_ROOT"

task="test"
label="unit (node --test via turbo)"
require_positive_execution=0
args=()
for arg in "$@"; do
	  if [ "$arg" = "--render" ]; then
	    task="test:render"
	    label="render (Jest/RNTL via turbo)"
	    require_positive_execution=1
  else
    args+=("$arg")
  fi
done

KF_REQUIRE_POSITIVE_EXECUTION="$require_positive_execution" run_capped "$label" -- \
  pnpm exec turbo run "$task" --output-logs=full "${args[@]}"
