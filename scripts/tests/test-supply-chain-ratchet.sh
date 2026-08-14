#!/usr/bin/env bash
# ATDD — Story 1.5 kickoff scope: supply-chain ratchet finalized.
# (a) No minimumReleaseAgeExclude record is stale (date-only = end-of-day UTC;
# timestamp records compared precisely) AND every exclusion entry carries an
# inline remove-after record (parity: undated exclusions cannot form).
# (b) minimumReleaseAge: 10080 intact; build allowlist minimal (esbuild only);
# 1.4 patch overrides preserved; image-size halves consistent (exact ignoreUntil
# + REMOVE marker), unexpired.
# Local-only test (never CI).
set -euo pipefail
if [ "${CI:-}" = "true" ]; then echo "SKIP [S5 supply-chain ratchet]: local-only harness arm"; exit 0; fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TEST_NAME="S5 supply-chain ratchet"
cd "$REPO_ROOT"
WS="pnpm-workspace.yaml"

fail() { echo "FAIL [$TEST_NAME]: $1" >&2; exit 1; }

[ -f "$WS" ] || fail "$WS missing"

# (a) Stale + parity scan (python rc is fatal — a schema surprise never goes green).
if ! stale=$(python3 - "$WS" <<'PYEOF'
import datetime, re, sys
ws = sys.argv[1]
now = datetime.datetime.now(datetime.timezone.utc).timestamp()
in_block = False
items = 0
dated = 0
stale = []
for line in open(ws):
    if line.startswith('minimumReleaseAgeExclude:'):
        in_block = True
        continue
    if in_block and line and not line.startswith((' ', '#')):
        in_block = False
    if not in_block or not re.match(r'^\s*-\s+\S', line):
        continue
    items += 1
    m = re.search(r'remove after ([0-9]{4}-[0-9]{2}-[0-9]{2}(?:T[0-9]{2}:[0-9]{2}Z)?)', line)
    if not m:
        print(f'UNDATED:{line.strip()}', file=sys.stderr)
        continue
    dated += 1
    d = m.group(1)
    if 'T' in d:
        t = datetime.datetime.strptime(d, '%Y-%m-%dT%H:%MZ').replace(tzinfo=datetime.timezone.utc).timestamp()
    else:
        t = datetime.datetime.strptime(d, '%Y-%m-%d').replace(tzinfo=datetime.timezone.utc).timestamp() + 86399
    if t <= now:
        stale.append(d)
print(f'stale:{" ".join(sorted(set(stale)))}' if stale else 'stale:none')
print(f'parity:{items}:{dated}')
sys.exit(2 if stale else 0)
PYEOF
); then rc=$?; [ "${rc:-1}" -eq 2 ] && fail "stale-dated minimumReleaseAgeExclude entries: $(printf '%s' "$stale" | head -2)" || fail "ratchet stale-scan engine failed (rc=$rc): $stale"
fi
par=$(printf '%s' "$stale" | grep '^parity:' | cut -d: -f2,3) || true
st=$(printf '%s' "$stale" | grep '^stale:' || true)
[ "$st" = "stale:none" ] || fail "stale-dated exclusions present: $st"
[ -n "$par" ] || fail "ratchet parity report missing (scanner took an early exit)"
items=${par%%:*}; dated=${par##*:}
[ "$items" -gt 0 ] || fail "no exclusion entries parsed — empty-scan green is invalid"
[ "$items" = "$dated" ] || fail "exclusion entries without inline remove-after records: $dated dated of $items total"

# (b1) Cooling period intact.
grep -q '^minimumReleaseAge: 10080$' "$WS" || fail "minimumReleaseAge: 10080 altered — cooling period must be final at 7 days"

# (b2) Build allowlist minimal — exactly esbuild:true under allowBuilds.
allowlist=$(awk '/^allowBuilds:/{f=1;next} /^[a-zA-Z]/{f=0} f' "$WS" | grep -E '^  [a-z@]' || true)
[ "$allowlist" = "  esbuild: true" ] || fail "allowBuilds not minimal — expected only 'esbuild: true', got: $(echo "$allowlist" | tr '\n' ' | ')"

# (b3) 1.4 patch overrides preserved (regression guard — never decayed by this story).
for ov in '"brace-expansion@>=4.0.0 <5.0.9": 5.0.9' '"js-yaml@>=4.0.0 <4.3.1": 4.3.1' 'uuid@7.0.3: 11.1.1' '"esbuild@>=0.18.0 <0.25.0": 0.28.2'; do
  grep -qF "$ov" "$WS" || fail "supply-chain patch override removed or altered: $ov"
done

# (b4) image-size halves consistent (exact line form), dated, unexpired.
grep -q 'GHSA-5p2g-fcmc-qvqq' "$WS" || fail "audit half missing GHSA-5p2g-fcmc-qvqq"
grep -q 'GHSA-w3rx-r6r6-pgpr' "$WS" || fail "audit half missing GHSA-w3rx-r6r6-pgpr"
grep -qF 'REMOVE 2026-09-12' "$WS" || fail "auditConfig half lacks REMOVE 2026-09-12 marker"
grep -qF 'ignoreUntil = 2026-09-12' osv-scanner.toml \
  || fail "osv-scanner.toml half drifted from exact 'ignoreUntil = 2026-09-12'"
# Expiry-instant granularity: OSV ignoreUntil is calendar-day granular; the test
# checks the same day boundary — halves flip together on 2026-09-12 (skew recorded
# in the story report info-note 4).
[ "$(date -u +%Y-%m-%d)" '<' "2026-09-12" ] || fail "image-size allowlist EXPIRED at/after 2026-09-12 without re-validation"

echo "PASS [$TEST_NAME]: exclusions all dated, none stale; 10080 cooling intact; allowlist minimal; overrides preserved; image-size halves dated & unexpired"
