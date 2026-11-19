#!/usr/bin/env bash
# Complete deterministic loop qualification through the project's capped runner.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"
cd "$REPO_ROOT"
if [ "${1:-}" = "--release-review" ] && [ "$#" -eq 1 ]; then
	reporters=(--test-reporter=tap)
	if [ -n "${LOOP_TEST_TAP_LOG:-}" ]; then
		reporters=(--test-reporter=tap --test-reporter-destination=stdout \
			--test-reporter=tap "--test-reporter-destination=$LOOP_TEST_TAP_LOG")
	fi
	run_capped "release-review acceptance" -- node --test "${reporters[@]}" \
		scripts/tests/implementation-loop-release-review.test.mjs \
		scripts/tests/implementation-loop-release-review-discovery.test.mjs \
		scripts/tests/implementation-loop-release-review-limits.test.mjs
	exit 0
fi
run_capped "implementation-loop self-test" -- node scripts/implementation-loop-self-test.mjs
