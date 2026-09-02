#!/usr/bin/env bash
# Integration contract: render-wrapper success requires positive Turbo work and
# authoritative Node or Jest child totals; an exit-zero zero-work runner is red.
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
. "$REPO_ROOT/scripts/dev/lib-filter.sh"

failures=()
scratch="$(mktemp -d)" || exit 98
trap 'rm -rf "$scratch"' EXIT

node_log="$scratch/node.log"
jest_log="$scratch/jest.log"
zero_log="$scratch/zero.log"
printf '%s\n' \
	'mobile:test: ℹ tests 2' \
	'mobile:test: ℹ pass 2' \
	'mobile:test: ℹ fail 0' \
	'Tasks:    1 successful, 1 total' >"$node_log"
printf '%s\n' \
	'mobile:test:render: Test Suites: 1 passed, 1 total' \
	'mobile:test:render: Tests:       2 passed, 2 total' \
	'Tasks:    1 successful, 1 total' >"$jest_log"
printf '%s\n' \
	'mobile:test:render: Test Suites: 0 total' \
	'mobile:test:render: Tests:       0 total' \
	'Tasks:    0 successful, 0 total' >"$zero_log"

kf_validate_positive_execution "$node_log" \
	|| failures+=("positive Node reporter totals were rejected")
kf_validate_positive_execution "$jest_log" \
	|| failures+=("positive Jest reporter totals were rejected")
kf_validate_positive_execution "$zero_log" >/dev/null 2>&1 \
	&& failures+=("zero-work reporter output passed non-vacuity validation")

mkdir -p "$scratch/bin"
printf '%s\n' \
	'#!/usr/bin/env bash' \
	'printf "%s\n" "mobile:test:render: Test Suites: 0 total" "mobile:test:render: Tests:       0 total" "Tasks:    0 successful, 0 total"' \
	'exit 0' >"$scratch/bin/pnpm"
chmod +x "$scratch/bin/pnpm"
if PATH="$scratch/bin:$PATH" bash "$REPO_ROOT/scripts/dev/test-unit.sh" --render --filter=mobile >"$scratch/wrapper.out" 2>&1; then
	failures+=("render wrapper passed an exit-zero zero-work Turbo/Jest run")
else
	grep -qF "non-vacuity: missing positive Turbo task totals" "$scratch/wrapper.out" \
		|| failures+=("zero-work wrapper failure omitted the Turbo non-vacuity diagnostic")
	grep -qF "non-vacuity: missing positive authoritative child test/suite totals" "$scratch/wrapper.out" \
		|| failures+=("zero-work wrapper failure omitted the child-runner non-vacuity diagnostic")
fi

if [ "${#failures[@]}" -ne 0 ]; then
	printf 'FAIL [test-unit-wrapper]: %s\n' "${failures[@]}" >&2
	exit 1
fi
printf 'PASS [test-unit-wrapper]: positive Node/Jest + Turbo totals accepted; zero-work render rejected\n'
