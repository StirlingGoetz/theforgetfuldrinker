#!/usr/bin/env bash
# Story 5.1 ATDD RED scaffold — 5.1-INT-001 (test-design-story-5-1 brief; gate-test precedent
# scripts/tests/test-check-catalog-performance.sh). Exercises the future derivation budget gate
# scripts/gates/check-palate-derivation-performance.sh — RED until DEV Task 4 creates it.
#
# Pinned gate CLI contract (development-integrity benchmark lane ONLY — no native/device/frame
# path, no --require-native-style claims; auto-picked by scripts/dev/test-integration.sh's
# scripts/gates/check-*.sh glob and scripts/check-all.sh):
#   check-palate-derivation-performance.sh [REPO_ROOT]
#     Benchmark over the 2.6 public surface: generateCatalogFixture at v1 volume (512 rows,
#     the ≥500 floor), a deterministic fixture→palate-entry mapping, censusCatalogFixture
#     non-vacuous census, machine-timed derivePalate passes judged by judgeDerivationBudget
#     (STRICT < 100 ms). Output names judge=judgeDerivationBudget, budget<100ms, the census,
#     and non-vacuous counters; VIOLATION: per offender; exit 0 only on PASS.
#   --selftest
#     Closed judge-semantics selftest over the six cases (0 and <100 pass; exactly 100, >100,
#     negative, and NaN all fail closed) printing a positive `checked=6` counter.
#   --derivation <module>
#     Planted-regression arm: benchmark the derivation module at <path> instead of the
#     production engine; a deliberately slow derivation must FAIL with a named VIOLATION.
set -uo pipefail
REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
failures=()
gate="$REPO_ROOT/scripts/gates/check-palate-derivation-performance.sh"
tmpdir="$(mktemp -d)"
trap 'rm -rf "$tmpdir"' EXIT

require_gate() { # $1: arm label
	if [ ! -f "$gate" ]; then
		failures+=("palate derivation gate missing (arm: $1) — RED until DEV Task 4 creates scripts/gates/check-palate-derivation-performance.sh")
		return 1
	fi
	return 0
}

# Arm 1 (P07-1): the development-integrity benchmark PASSes non-vacuously over the censused
# 2.6 v1-volume corpus (512 rows, 512/512 conforming) under the strict <100 ms budget.
if require_gate "benchmark"; then
	run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("benchmark gate failed on the committed corpus: $run")
	printf '%s' "$run" | grep -qF 'entries generated = 512' || failures+=("benchmark did not prove the 512-row v1-volume corpus census: $run")
	printf '%s' "$run" | grep -qF '512/512' || failures+=("benchmark census is not non-vacuous (512/512 conforming expected): $run")
	printf '%s' "$run" | grep -qF 'judge=judgeDerivationBudget' || failures+=("benchmark receipt does not name the 2.6 judge: $run")
	printf '%s' "$run" | grep -qF 'budget<100ms' || failures+=("benchmark does not pin the strict <100 ms budget: $run")
	printf '%s' "$run" | grep -qF 'PASS' || failures+=("benchmark did not PASS at v1 volumes: $run")
fi

# Arm 2 (P07-2): judge semantics selftest — strict less-than; equality, negative, NaN fail closed.
if require_gate "selftest"; then
	selftest="$(bash "$gate" --selftest 2>&1)" || failures+=("judge selftest failed: $selftest")
	printf '%s' "$selftest" | grep -qF 'checked=6' || failures+=("judge selftest lacks the positive six-case counter: $selftest")
fi

# Arm 3 (P07-3): planted regression — a deliberately slow derivation FAILS the gate with a
# named VIOLATION (the gate is non-vacuous, never a silent pass).
if require_gate "planted-regression"; then
	slow="$tmpdir/slow-derivation.mjs"
	cat > "$slow" <<'EOF'
export function derivePalate() {
	const start = performance.now();
	while (performance.now() - start < 150) {
		// planted regression: deliberately exceeds the 100 ms derivation budget
	}
	return { flavor: { families: [], leaning: null }, intensity: [] };
}
EOF
	planted="$(bash "$gate" --derivation "$slow" "$REPO_ROOT" 2>&1)" && failures+=("planted slow derivation PASSED the gate (vacuous gate)")
	printf '%s' "$planted" | grep -qF 'VIOLATION' || failures+=("planted regression lacked a named VIOLATION: $planted")
fi

# Arm 4 (P07-4): the lane stays typed development-integrity evidence — the gate output never
# claims native/device/frame evidence (E5-R06; the 4.1 receipts and RQ-4.1 stay untouched).
if require_gate "receipt"; then
	run="$(bash "$gate" "$REPO_ROOT" 2>&1)" || failures+=("receipt arm could not run the gate: $run")
	printf '%s' "$run" | grep -qiE 'native|emulator|maestro|gfxinfo' && failures+=("the derivation benchmark must stay a headless development-integrity lane (native/device claim found): $run")
fi

if [ "${#failures[@]}" -gt 0 ]; then
	printf 'FAIL test-check-palate-derivation-performance (%s arms failed):\n' "${#failures[@]}" >&2
	for failure in "${failures[@]}"; do
		printf '  - %s\n' "$failure" >&2
	done
	exit 1
fi
echo "PASS test-check-palate-derivation-performance"
