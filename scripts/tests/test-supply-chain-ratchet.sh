#!/usr/bin/env bash
# ATDD — Story 1.5 kickoff scope: supply-chain ratchet finalized.
# (a) No minimumReleaseAgeExclude entry whose recorded "remove after" date is in
# the past (stale exclusions silently weaken the cooling period).
# (b) minimumReleaseAge: 10080 intact; build allowlist minimal (esbuild only);
# 1.4 patch overrides preserved; image-size allowlist halves consistent, dated,
# unexpired.
# Red pre-implementation: stale 2026-08-12/13/14-dated entries are present in
# pnpm-workspace.yaml TODAY (proves the red is meaningful).
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="S5 supply-chain ratchet"
cd "$REPO_ROOT"
WS="pnpm-workspace.yaml"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$WS" ] || fail "$WS missing"

# (a) Stale-date prune: every "remove after D" recorded date must be > today.
today="$(date -u +%s)"
stale=$(
  grep -oE 'remove after [0-9]{4}-[0-9]{2}-[0-9]{2}(T[0-9]{2}:[0-9]{2}[zZ]?)?' "$WS" | while read -r _ _ d; do
    base="${d:0:10}"
    if [ "$(date -u -d "$base" +%s 2>/dev/null || echo 0)" -le "$today" ]; then
      echo "$base"
    fi
  done | sort -u
) || true
[ -z "$stale" ] || fail "stale-dated minimumReleaseAgeExclude entries not pruned (dates: $(echo "$stale" | tr '\n' ' '))"

# (b1) Cooling period intact.
grep -q '^minimumReleaseAge: 10080$' "$WS" || fail "minimumReleaseAge: 10080 altered — cooling period must be final at 7 days"

# (b2) Build allowlist minimal — exactly esbuild:true under allowBuilds.
allowlist=$(awk '/^allowBuilds:/,/^[^ #]/' "$WS" | grep -E '^  [a-z@]' || true)
[ "$allowlist" = "  esbuild: true" ] || fail "allowBuilds not minimal — expected only 'esbuild: true', got: $(echo "$allowlist" | tr '\n' ' | ')"

# (b3) 1.4 patch overrides preserved (regression guard — never decayed by this story).
for ov in '"brace-expansion@>=4.0.0 <5.0.9": 5.0.9' '"js-yaml@>=4.0.0 <4.3.1": 4.3.1' 'uuid@7.0.3: 11.1.1' '"esbuild@>=0.18.0 <0.25.0": 0.28.2'; do
  grep -qF "$ov" "$WS" || fail "supply-chain patch override removed or altered: $ov"
done

# (b4) image-size halves consistent, dated, unexpired.
grep -q 'GHSA-5p2g-fcmc-qvqq' "$WS" || fail "audit half missing GHSA-5p2g-fcmc-qvqq"
grep -q 'GHSA-w3rx-r6r6-pgpr' "$WS" || fail "audit half missing GHSA-w3rx-r6r6-pgpr"
grep -qF 'REMOVE 2026-09-12' "$WS" || fail "auditConfig half lacks REMOVE 2026-09-12 marker"
grep -qF '2026-09-12' osv-scanner.toml || fail "osv-scanner.toml half lacks 2026-09-12 expiry"
[ "$(date -u +%s)" -lt "$(date -u -d 2026-09-12 +%s)" ] || fail "image-size allowlist EXPIRED past 2026-09-12 without re-validation"

echo "PASS [$TEST_NAME]: no stale exclusions; 10080 cooling intact; allowlist minimal; overrides preserved; image-size halves dated & unexpired"
