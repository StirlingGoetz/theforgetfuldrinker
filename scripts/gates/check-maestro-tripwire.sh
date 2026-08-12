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

# real routes = any route DIRECTORY under app/ OR any route FILE other than the
# placeholder-era/special files (index.*, _layout.*, +html.*, +not-found.*).
# A file-based first route (e.g. app/log.tsx) is just as real as a directory
# route (EC-8/BH-7): directories alone would let a growing shell keep the
# stale placeholder green.
real_routes=0
for d in "$APP_DIR"/*/; do
	[ -d "$d" ] && real_routes=1 && break
done
if [ "$real_routes" -eq 0 ]; then
	for f in "$APP_DIR"/*.tsx "$APP_DIR"/*.ts "$APP_DIR"/*.jsx "$APP_DIR"/*.js; do
		[ -f "$f" ] || continue
		base="$(basename "$f")"
		case "$base" in
			index.*|_layout.*|+html.*|+not-found.*) continue ;;
		esac
		real_routes=1
		break
	done
fi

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
# a real flow = any Maestro flow file (recursed) that is not the placeholder
# smoke — in ANY name variant (.yaml/.yml), so renames can't fake green (EC-9)
real_flows="$(find "$MAESTRO_DIR" -type f \( -name '*.yml' -o -name '*.yaml' \) ! -name 'placeholder-smoke.yaml' ! -name 'placeholder-smoke.yml' | wc -l)"
if [ "$real_flows" -eq 0 ]; then
	printf 'VIOLATION: maestro-tripwire: .maestro/: tripwire fired — app shell has real routes but only the placeholder smoke flow exists; a placeholder that no-ops green forever is forbidden (epics.md Stories 1.4 / 2.4 / 2.6)\n' >&2
	exit 1
fi
printf 'PASS: maestro-tripwire: real routes with real Maestro flow (%s flow(s))\n' "$real_flows"
