#!/usr/bin/env bash
# ATDD — Story 1.2 AC1/AC6: apps/mobile Expo scaffold exists and bundle-compiles for both
# platforms (headless cold-start proxy — no emulator/simulator exists in the devcontainer;
# `expo export` performs the full Metro bundle compile; runtime render proof arrives with
# the 1.4 Maestro stubs / Epic-2 E2E harness). Offline flags honored (AD-1, R-005).
set -uo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "$REPO_ROOT/scripts/tests/lib/expect.sh"

M="$REPO_ROOT/apps/mobile"
for f in package.json app.json metro.config.js babel.config.js app/_layout.tsx app/index.tsx; do
  [ -f "$M/$f" ] || FAILURES+=("apps/mobile/$f missing")
done

if [ "${#FAILURES[@]}" -eq 0 ]; then
  printf '%s' "$(cat "$M/package.json")" | grep -q '"name": "mobile"' || FAILURES+=("apps/mobile package name must be 'mobile'")
  grep -q '@forgetfuldrinker/design-tokens"' "$M/app/index.tsx" \
    || FAILURES+=("placeholder screen does not import design-tokens via the public entry point")
  grep -q '@forgetfuldrinker/design-tokens/' "$M/app/index.tsx" \
    && FAILURES+=("placeholder screen uses a deep design-tokens import (public entry only)") || true

  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  note "running expo export (android + ios bundle compile) — headless cold-start proxy"
  if ! out="$(cd "$REPO_ROOT" && CI=1 EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 pnpm --filter mobile exec expo export --platform android --platform ios --output-dir "$TMP/export" 2>&1)"; then
    FAILURES+=("expo export failed: $(printf '%s' "$out" | tail -8 | tr '\n' ' ')")
  else
    bundles="$(find "$TMP/export" -type f \( -name '*.hbc' -o -name '*.jsbundle' -o -name '*.js' \) | wc -l)"
    [ "$bundles" -gt 0 ] || FAILURES+=("expo export produced no JS bundle artifacts")
    for needle in android ios; do
      find "$TMP/export" -type f \( -name '*.hbc' -o -name '*.jsbundle' -o -name '*.js' \) | grep -q "$needle" \
        || FAILURES+=("expo export produced no bundle for platform: $needle")
    done
    # AA-1 strengthening: the shipped bundle must actually CONTAIN the placeholder screen's
    # marker string (render-target present in the bundle, not just any entry bundle).
    if ! find "$TMP/export" -type f -name '*.hbc' -exec grep -alq "placeholder" {} +; then
      FAILURES+=("exported bundle does not contain the placeholder screen marker")
    fi
  fi
fi

summarize "apps/mobile scaffold + headless cold-start proxy (AC1/AC6)"
