#!/usr/bin/env bash
# Story 1.4 AC1 — Maestro placeholder tripwire.
# The placeholder smoke flow must not no-op green forever (epics.md Story 1.4):
# while apps/mobile/app carries ONLY the placeholder era layout (no route
# directories), .maestro/placeholder-smoke.yaml is the expected flow. Once the
# shell has real routes (any directory appears under apps/mobile/app — the
# Story 2.4 seed is (tabs)/, log/, entry/, settings/), .maestro/ must contain
# at least one real flow (any *.yaml/*.yml that is not placeholder-smoke.yaml).
# Story 2.6 retires the tripwire by making the real flow the harness.
# Tripwire contract documented in docs/ci-cd.md §Maestro tripwire.
# Usage: check-maestro-tripwire.sh [target-root]
# Exit: 0 pass · 1 VIOLATION line(s) · 2 operational error (missing input).
set -euo pipefail

error() { printf 'ERROR: %s\n' "$1" >&2; exit 2; }
TARGET="$(cd "${1:-.}" 2>/dev/null && pwd)" || error "target root missing: ${1:-.}"

APP_DIR="$TARGET/apps/mobile/app"
[ -d "$APP_DIR" ] || error "apps/mobile/app/ not found under $TARGET (vacuous pass refused)"

real_routes=0
for d in "$APP_DIR"/*/; do
	[ -d "$d" ] && real_routes=1 && break
done

MAESTRO_DIR="$TARGET/.maestro"

if [ "$real_routes" -eq 0 ]; then
	# Placeholder era — the smoke flow must exist and be the trivial cold-open.
	if [ ! -f "$MAESTRO_DIR/placeholder-smoke.yaml" ]; then
		printf 'VIOLATION: maestro-tripwire: .maestro/: placeholder era but placeholder-smoke.yaml missing (Story 1.4 AC1)\n' >&2
		exit 1
	fi
	printf 'PASS: maestro-tripwire: placeholder era — trivial smoke flow present\n'
	exit 0
fi

# Real routes exist: .maestro/ must carry at least one non-placeholder flow.
if [ ! -d "$MAESTRO_DIR" ]; then
	printf 'VIOLATION: maestro-tripwire: .maestro/: tripwire fired — app shell has real routes but .maestro/ is missing; make the Maestro flow real (epics.md Stories 1.4 / 2.4 / 2.6)\n' >&2
	exit 1
fi
real_flows="$(find "$MAESTRO_DIR" -maxdepth 1 -type f \( -name '*.yml' -o -name '*.yaml' \) ! -name 'placeholder-smoke.yaml' | wc -l)"
if [ "$real_flows" -eq 0 ]; then
	printf 'VIOLATION: maestro-tripwire: .maestro/: tripwire fired — app shell has real routes but only the placeholder smoke flow exists; a placeholder that no-ops green forever is forbidden (epics.md Stories 1.4 / 2.4 / 2.6)\n' >&2
	exit 1
fi
printf 'PASS: maestro-tripwire: real routes with real Maestro flow (%s flow(s))\n' "$real_flows"
