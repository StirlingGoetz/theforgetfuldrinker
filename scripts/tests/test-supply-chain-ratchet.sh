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

# (a) Stale-date prune: every "remove after D" record must not be in the past.
# Date-only records are interpreted as end-of-day UTC; full timestamps compared
# precisely. (S5 finding F-1: a date-only 2026-08-14 prune at 04:54Z was
# premature for 2026-08-07-published packages still inside the rolling window —
# hence timestamp-precision for boundary batches.)
today="$(date -u +%s)"
stale=$(
  python3 - "$WS" <<'PYEOF'
import re, sys, datetime
ws = sys.argv[1]
now = datetime.datetime.now(datetime.timezone.utc).timestamp()
stale = []
for line in open(ws):
    m = re.search(r'remove after ([0-9]{4}-[0-9]{2}-[0-9]{2}(?:T[0-9]{2}:[0-9]{2}Z)?)', line)
    if not m:
        continue
    d = m.group(1)
    if 'T' in d:
        t = datetime.datetime.strptime(d, '%Y-%m-%dT%H:%MZ').replace(tzinfo=datetime.timezone.utc).timestamp()
    else:
        t = datetime.datetime.strptime(d, '%Y-%m-%d').replace(tzinfo=datetime.timezone.utc).timestamp() + 86399
    if t <= now:
        stale.append(d)
print('\n'.join(sorted(set(stale))))
PYEOF
) || true
[ -z "$stale" ] || fail "stale-dated minimumReleaseAgeExclude entries not pruned (records: $(echo "$stale" | tr '\n' ' '))"

# (b1) Cooling period intact.
grep -q '^minimumReleaseAge: 10080$' "$WS" || fail "minimumReleaseAge: 10080 altered — cooling period must be final at 7 days"

# (b2) Build allowlist minimal — exactly esbuild:true under allowBuilds.
allowlist=$(awk '/^allowBuilds:/{f=1;next} /^[a-zA-Z]/{f=0} f' "$WS" | grep -E '^  [a-z@]' || true)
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
