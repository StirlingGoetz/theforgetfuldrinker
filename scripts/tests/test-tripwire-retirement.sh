#!/usr/bin/env bash
# ATDD — Story 2.6 AC3 (M family: the D-26-2 Maestro tripwire RETIREMENT, test-design-story-2-6.md §H).
# The retirement is itself ATDD-pinned (design Coverage Plan M1–M3): the re-anchored needles in
# test-ci-structure.sh go RED on the pre-retirement tree at step 4 and GREEN from Task 6 onward;
# THIS wrapper carries the anti-rot selftest over fixture trees + the deletion/dangling/extractor
# arms that close the boundary both directions (nothing deleted silently; nothing left dangling)
# + the X4b/X4c docs-row pins whose owning waves are Task 6 / Task 4 respectively.
#
# GATE/HARNESS CONTRACT (pinned for DEV, design §H):
#   Task 6 adds an OPTIONAL [target-root] to scripts/tests/test-ci-structure.sh in the EXACT form
#     REPO_ROOT="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
#   (default = repo root ⇒ ZERO CI/local behavior change; check-all passes no arg, test-integration
#   passes $REPO_ROOT — both resolve to the default). This wrapper's M2 matrix invokes the structure
#   test with a fixture root as $1; until that parameter lands, the capability arm below is a NAMED
#   harness-capability red (honestly classified per design concern #5 — never skipped).
#   Fixture trees scripts/tests/fixtures/check-ci-retirement/{full,partial-ci,partial-docs,decoy-marker (step 6a)} mirror
#   EVERY input test-ci-structure.sh consumes (byte-copied from the baseline repo) so ONE contract
#   serves real invocation and fixtures (D-25-6 pattern clone). State semantics:
#     full         = complete retirement surface (ci.yml step removed · mobile-e2e comment fixed off
#                    the deleted gate name · docs §Maestro tripwire → RETIRED status line carrying the
#                    two pinned tokens on one line · inventory row L11 rewritten off the enumeration)
#     partial-ci   = full MINUS the ci.yml step removal  (dangling half: step still wired — MUST bite)
#     partial-docs = full MINUS the docs update          (dangling half: RETIRED note never landed — MUST bite)
# STEP-4 RED SHAPE (binding, no-false-green #1): at baseline both retired artifacts are PRESENT and
# dangling references exist in ci.yml/mobile-e2e.yml — every M3 arm fails loudly naming what remains;
# the M2 matrix is blocked on the NAMED capability red. All green from Task 6 onward.
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$REPO_ROOT"
source "$REPO_ROOT/scripts/tests/lib/expect.sh"
source "$REPO_ROOT/scripts/tests/lib/workflow-location.sh"
WORKFLOW_DIR="$(workflow_definitions_dir "$REPO_ROOT")" || { echo "FAIL [tripwire retirement]: workflow definition locations are ambiguous" >&2; exit 1; }

# req_file/req_dir are local helpers in test-ci-structure.sh, not part of expect.sh — define the
# same shapes here (the shared lib carries only gate_exists/expect_*/summarize).
req_file() { # <rel-path> <label>
	[ -f "$REPO_ROOT/$1" ] || FAILURES+=("$2: missing file $1")
}
req_dir() { # <rel-path> <label>
	[ -d "$REPO_ROOT/$1" ] || FAILURES+=("$2: missing directory $1")
}

CI_STRUCTURE="$REPO_ROOT/scripts/tests/test-ci-structure.sh"
FIX="$REPO_ROOT/scripts/tests/fixtures/check-ci-retirement"

# The two artifacts Task 6 deletes (D-26-2 complete consumer census — nothing else references them).
DELETED_GATE="scripts/gates/check-maestro-tripwire.sh"
DELETED_WRAPPER="scripts/tests/test-tripwire.sh"

# ── M2: retirement fixture selftest (anti-rot for the re-anchor; D-25-6 / 2.4-extractor precedent) ──

# Fixture-tree presence guard (§I canon a: haystacks proven present + non-empty before any match).
for T in full partial-ci partial-docs; do
	req_dir "scripts/tests/fixtures/check-ci-retirement/$T" "M2 fixture tree $T"
done
req_file "scripts/tests/fixtures/check-ci-retirement/full/.github/workflows/ci.yml" "M2 fixture census (full carries the consumed mirror)"
# D-26a-18 (step 4 RE-ENTRY bounce #2, F-6b-1): the nearmiss-ci tree's presence + its ci.yml mirror are
# proven before any match over them (§I canon a) — separate guard lines so no existing arm is touched.
req_dir "scripts/tests/fixtures/check-ci-retirement/nearmiss-ci" "M2f fixture tree nearmiss-ci"
req_file "scripts/tests/fixtures/check-ci-retirement/nearmiss-ci/.github/workflows/ci.yml" "M2f fixture census (nearmiss-ci carries the consumed mirror + one planted near-miss line)"

# Capability arm: does test-ci-structure.sh accept [target-root] yet? (§H pinned form — any other
# shape = same-pass re-anchor of this needle with a recorded deviation, house pattern.)
if ! grep -qF 'REPO_ROOT="${1:-' "$CI_STRUCTURE"; then
	FAILURES+=("M2-reanchor-selftest: NAMED CAPABILITY RED — test-ci-structure.sh lacks the [target-root] parameter (§H pinned form REPO_ROOT=\"\${1:-…}; default = repo root, zero CI behavior change; lands with Task 6) — the partial/full retirement fixture matrix CANNOT execute until it does (design concern #5: honestly classified capability red, never skipped)")
else
	# Capability present (post-Task-6): run the structure test over each fixture tree via $1.
	run_structure() { # <tree> → sets s_rc / s_out
		s_out="$(bash "$CI_STRUCTURE" "$FIX/$1" 2>&1)"; s_rc=$?
	}

	# M2a — full retirement PASSES (the re-anchored needles + every standing arm green over the mirror).
	run_structure full
	if [ "$s_rc" -ne 0 ]; then
		FAILURES+=("M2a-full-retirement-passes: expected PASS over the full fixture tree, got rc=$s_rc: $(printf '%s' "$s_out" | grep -m3 '^FAIL\|missing\|forbidden')")
	fi

	# M2b — partial-ci MUST BITE naming the dangling half (RETIRED note present but ci.yml step wired).
	run_structure partial-ci
	if [ "$s_rc" -eq 0 ]; then
		FAILURES+=("M2b-partial-ci-bites: expected FAIL over the partial-ci tree, got PASS — a planted dangling ci.yml step was NOT caught (re-anchor drift / R-005 false-green)")
	elif ! printf '%s' "$s_out" | grep -F -- "forbidden pattern" | grep -qF -- ".github/workflows/ci.yml"; then
		FAILURES+=("M2b-partial-ci-bites: failure does not name the dangling half — expected a forbidden-pattern hit IN .github/workflows/ci.yml, got: $(printf '%s' "$s_out" | grep '^  - ' | head -3)")
	fi

	# M2c — partial-docs MUST BITE naming the dangling half (step removed but RETIRED note absent).
	run_structure partial-docs
	if [ "$s_rc" -eq 0 ]; then
		FAILURES+=("M2c-partial-docs-bites: expected FAIL over the partial-docs tree, got PASS — a missing RETIRED marker was NOT caught (re-anchor drift / R-005 false-green)")
	elif ! printf '%s' "$s_out" | grep -iF -- "missing required pattern" | grep -qF -- "docs/ci-cd.md"; then
		FAILURES+=("M2c-partial-docs-bites: failure does not name the dangling half — expected a missing-pattern hit IN docs/ci-cd.md, got: $(printf '%s' "$s_out" | grep '^  - ' | head -3)")
	fi

	# M2f — nearmiss-ci PASSES under the STRICT forbid needle (D-26a-18 self-proof; step 4 RE-ENTRY bounce #2, F-6b-1).
	# The tree is the FULL retirement surface + one planted ci.yml line matching ONLY a LOOSENEED form of M1's
	# 'check-maestro-tripwire\.sh' needle (dot as wildcard): `run: bash scripts/gates/check-maestro-tripwireXsh`.
	# Strict needle ⇒ no hit anywhere in the tree ⇒ PASS. Any loosened/shortened ci.yml forbid regex false-fires
	# on that line and REDs here — the S-2 mutant class (one character-class loosen, every lane green) is now
	# pinned by its own planted bytes; M1's drift pins above still guard the needle's presence/removal.
	run_structure nearmiss-ci
	if [ "$s_rc" -ne 0 ]; then
		FAILURES+=("M2f-nearmiss-passes: expected PASS over the nearmiss-ci tree (its only planted line matches ONLY a loosened needle form), got rc=$s_rc — M1's ci.yml forbid regex is LOOSER than the pinned strict 'check-maestro-tripwire\\.sh' (false-fire on a non-deleted name; R-005 re-anchor drift, D-26a-18): $(printf '%s' "$s_out" | grep -m3 '^FAIL\|missing\|forbidden')")
	fi
fi

# M1 drift pin (anti-drift for the re-anchor itself): test-ci-structure.sh must KEEP carrying the
# step-4 re-anchored contract through Tasks 1–5 AND honor it at Task 6 (the needles are the pin;
# a "cleanup" that removes them defeats the ATDD retirement control). Unique tokens, matched in the
# REAL harness file (never this wrapper — §I canon b).
grep -qF 'ci tripwire RETIRED' "$CI_STRUCTURE" \
	|| FAILURES+=("M1-drift-pin: test-ci-structure.sh no longer carries the pinned M1 re-anchor label 'ci tripwire RETIRED' — the retirement needle was altered/removed (design §H; recorded deviation required)")
grep -qF 'RETIRED[^\n]*Story 2\.6' "$CI_STRUCTURE" \
	|| FAILURES+=("M1-drift-pin: test-ci-structure.sh no longer carries the compound RETIRED+Story-2.6 marker needle (design §H pinned tokens) — recorded deviation required")

# ── M2d — region-scoped RETIRED marker (step 6a addition; D-26a-15) ────────────────────────────────────
# PROVEN FALSE-GREEN this step: a decoy line carrying the compound tokens in an UNRELATED docs section makes
# test-ci-structure.sh's whole-file M1 needle PASS while the real §Maestro tripwire status line is absent —
# the marker text is quotable (amendment-history/audit notes quote status lines), so token uniqueness alone
# does not defend the pin (§I canon b: "never loose enough to false-fire on neighboring prose"). This arm
# scopes the requirement to the region: extract the section from its header to the next '## ' heading and
# require the compound marker INSIDE it. Self-proof = the decoy-marker fixture (whole-file needle satisfied,
# in-region absent ⇒ this arm BITES while M1 passes). Real-root invocation keeps the live doc pinned too.

check_region() { # <doc-path> <label> <expect: present|absent> — marker state INSIDE the tripwire region only
	local doc="$1" label="$2" expect="$3" region st
	[ -f "$doc" ] || { FAILURES+=("$label: docs file missing ($doc) — named precondition"); return; }
	grep -qF "## Maestro tripwire" "$doc" || { FAILURES+=("$label: section header '## Maestro tripwire' absent from $doc — the region cannot be extracted (named precondition)"); return; }
	region="$(awk '/^## [^#]/{if(f&&seen)exit} /^## Maestro tripwire/{f=1;seen=1} f' "$doc")"
	if [ -z "$region" ]; then FAILURES+=("$label: region extraction EMPTY — the marker state is unprovable (no-false-green #2, named)"); return; fi
	if printf '%s\n' "$region" | grep -qE 'Status:[[:space:]]*RETIRED.*Story 2\.6'; then st=present; else st=absent; fi
	[ "$st" = "$expect" ] || FAILURES+=("$label: expected the compound RETIRED marker $expect INSIDE the §Maestro tripwire region, got $st (a whole-file decoy elsewhere does not satisfy this pin — D-26a-15)")
	echo "  M2d $label: region lines = $(printf '%s\n' "$region" | wc -l) · marker in-region = $st (expected $expect)"
}

check_region "$FIX/full/docs/ci-cd.md" "M2d-full-passes" present
check_region "$REPO_ROOT/docs/ci-cd.md" "M2d-real-root-live-pin" present
check_region "$FIX/partial-docs/docs/ci-cd.md" "M2d-partial-docs-bites" absent
check_region "$FIX/decoy-marker/docs/ci-cd.md" "M2d-decoy-marker-bites" absent

# ── M2e — grep_forbid comment-stripping binding (step 6a addition; D-26a-16) ───────────────────────────
# PROVEN BY EXECUTION over staged trees this step: the EC-14 sed strips every comment whose '#' is preceded
# by a space character (trailing AND indented whole-line comments); only COLUMN-0 '#...' lines survive
# stripping and can false-fire. The MEASURED binding — not §H's prose wording — is pinned here against the
# REAL helper bytes, extracted verbatim from test-ci-structure.sh at run time; any future edit to that sed
# (or its move out of the file) desyncs a probe expectation and REDs namedly:

m2e_probe() {
	local gf_src tmpd saved_repo_root code_hits trail_hits indent_hits col0_hits
	gf_src="$(sed -n '/^grep_forbid() {/,/^}/p' "$CI_STRUCTURE")"
	if [ -z "$gf_src" ]; then FAILURES+=("M2e: the grep_forbid function cannot be extracted from test-ci-structure.sh — the pin itself moved/renamed (D-26a-16; record a deviation and re-anchor this arm)"); return; fi
	tmpd="$(mktemp -d)" || { FAILURES+=("M2e: mktemp failed — the probe cannot run (named precondition)"); return; }
	saved_repo_root="$REPO_ROOT"; REPO_ROOT="$tmpd"
	# The extracted helper is namespaced (m2e_gf) and its failure channel redirected to a PROBE-LOCAL array:
	# this arm must never touch the wrapper's global FAILURES accumulator — resetting it would silently swallow
	# every prior arm's reds before summarize runs (a self-inflicted false green; caught by step 6a scrutiny).
	eval "$(printf '%s' "$gf_src" | sed -e '1s/^grep_forbid() {/m2e_gf() {/' -e 's/FAILURES+=/PFAILURES+=/g')"
	PFAILURES=()
	printf 'run: bash scripts/gates/check-maestro-tripwire.sh\n' > "$tmpd/code.yml"
	printf 'run: echo ok  # check-maestro-tripwire.sh (trailing comment)\n' > "$tmpd/trail.yml"
	printf 'jobs:\n    # check-maestro-tripwire.sh (indented whole-line comment)\n' > "$tmpd/indent.yml"
	printf '# check-maestro-tripwire.sh (column-0 comment)\n' > "$tmpd/col0.yml"
	PFAILURES=(); m2e_gf "code.yml" 'check-maestro-tripwire\.sh' probe;   code_hits=${#PFAILURES[@]}
	PFAILURES=(); m2e_gf "trail.yml" 'check-maestro-tripwire\.sh' probe;  trail_hits=${#PFAILURES[@]}
	PFAILURES=(); m2e_gf "indent.yml" 'check-maestro-tripwire\.sh' probe; indent_hits=${#PFAILURES[@]}
	PFAILURES=(); m2e_gf "col0.yml" 'check-maestro-tripwire\.sh' probe;   col0_hits=${#PFAILURES[@]}
	REPO_ROOT="$saved_repo_root"; rm -rf "$tmpd"
	echo "  M2e comment-shape matrix (measured binding over the REAL helper bytes): code=$code_hits · trailing-comment=$trail_hits · indented-wholeline=$indent_hits · column0=$col0_hits (expected 1·0·0·1)"
	[ "$code_hits" -eq 1 ] || FAILURES+=("M2e: a CODE-context mention of the deleted name did NOT bite (the sed now eats real content, or the forbid changed) — measured code_hits=$code_hits")
	[ "$trail_hits" -eq 0 ] || FAILURES+=("M2e: a TRAILING space-anchored comment false-fired the forbid (EC-14 stripping regressed) — measured trail_hits=$trail_hits")
	[ "$indent_hits" -eq 0 ] || FAILURES+=("M2e: an INDENTED whole-line comment false-fired the forbid (the [[:space:]]# strip no longer reaches indented comments — re-adjudicate §H's wording) — measured indent_hits=$indent_hits")
	[ "$col0_hits" -eq 1 ] || FAILURES+=("M2e: a COLUMN-0 whole-line comment did NOT bite (the surviving false-fire surface was widened away or the forbid changed — re-adjudicate §H's no-mention constraint before any workflow edit) — measured col0_hits=$col0_hits")
}
m2e_probe

# ── M3: deletion absence-by-design + zero dangling references + extractor stays wired ─────────────

for f in "$DELETED_GATE" "$DELETED_WRAPPER"; do
	if [ -e "$REPO_ROOT/$f" ]; then
		FAILURES+=("M3-deletion-absence-by-design: $f STILL PRESENT — Task 6 deletes it (the absence is asserted BY DESIGN, not drift; red until the deletion lands)")
	fi
done

# Dangling-reference sweep over scripts/ + .github/: zero references to either deleted name may
# survive post-retirement. The two RETIREMENT-RECORDING harnesses are excluded by design — they must
# name the retired artifacts (that IS the pin; D-26-2 "different mechanism … named so a future pass
# does not clean it up by accident"): this wrapper + test-ci-structure.sh (its M1 forbid needle).
scanned=0; hits=""
while IFS= read -r f; do
	case "$f" in
		scripts/tests/test-tripwire-retirement.sh|scripts/tests/test-ci-structure.sh) continue ;; # the pin itself
		scripts/tests/fixtures/check-ci-retirement/*) continue ;; # the selftest's planted states (fixture class, not live tree)
	esac
	[ -s "$REPO_ROOT/$f" ] || continue # §I canon a: only non-empty haystacks count as scanned
	scanned=$((scanned + 1))
	m="$(grep -nF -- 'check-maestro-tripwire' "$REPO_ROOT/$f" 2>/dev/null | head -3)" && { [ -n "$m" ] && hits="${hits}${hits:+; }$f: $(printf '%s' "$m" | cut -c1-80 | tr '\n' ' ')"; }
	m="$(grep -nF -- 'test-tripwire.sh' "$REPO_ROOT/$f" 2>/dev/null | head -3)" && { [ -n "$m" ] && hits="${hits}${hits:+; }$f: $(printf '%s' "$m" | cut -c1-80 | tr '\n' ' ')"; }
done < <(find scripts .github -type f \( -name '*.sh' -o -name '*.yml' -o -name '*.yaml' -o -name '*.mjs' \) 2>/dev/null | sort)
echo "  M3 dangling-ref sweep: files scanned = $scanned (non-empty; the two retirement-recording harnesses excluded as the pin itself)"
if [ "$scanned" -eq 0 ]; then
	FAILURES+=("M3-dangling-refs: ZERO non-empty haystacks under scripts/ + .github/ — the sweep is vacuous, RED by §I canon (never a silent pass)")
elif [ -n "$hits" ]; then
	FAILURES+=("M3-dangling-refs: references to deleted names survive in: $hits (pre-retirement state at step 4 — Task 6 removes them all; any survivor post-Task 6 = finding, never accepted drift)")
fi

# Extractor stays wired (D-26-2 "different mechanism"): the single-source string extractor against
# the REAL flow must survive retirement untouched. GREEN guard by design at baseline.
req_file "apps/mobile/src/strings/en.ts" "M3 extractor stays wired (strings module)"
req_file ".maestro/shell-smoke.yaml" "M3 extractor stays wired (real flow)"
for F in legal drift trunc comment; do
	req_dir "scripts/tests/fixtures/maestro-flow-$F" "M3 extractor fixture $F stays wired"
done
grep -qF 'maestro_flow_sourced() {' "$CI_STRUCTURE" \
	|| FAILURES+=("M3-extractor-stays-wired: test-ci-structure.sh no longer defines the single-source extractor (D-26-2: different mechanism — a red here = accidental cleanup of a named control)")

# ── X4b/X4c — docs rows land with their owning waves (design Coverage Plan X4, P1 guards) ─────────
# Placement of record: the budget half (X4a: §Performance budgets section + '2000 ms' statement) rides
# the B wrapper beside its Task-2 wave; these two structural-docs pins ride THIS lane. Whole-file greps
# cannot scope to a region and docs/ci-cd.md KEEPS ratified historical "tripwire" mentions byte-stable
# after retirement (DR governance line; mobile-e2e inventory row) — so both pins are ROW-SCOPED with
# haystack-present guards (§I canon): the named red carries its own wave's exit condition.

docs_ci_row="| \`$WORKFLOW_DIR/ci.yml\` |"
row11="$(grep -F -- "$docs_ci_row" "$REPO_ROOT/docs/ci-cd.md" 2>/dev/null | head -n 1)"
if [ -z "$row11" ]; then
	FAILURES+=("X4b-docs-inventory-row: the ci.yml inventory row is NOT found in docs/ci-cd.md — haystack missing (precondition, named; §H's rewrite target absent entirely)")
elif printf '%s' "$row11" | grep -qF -- 'tripwire'; then
	FAILURES+=("X4b-docs-inventory-row: NAMED RED — the ci.yml inventory row STILL enumerates the tripwire as an active gate (Task 6 rewrites it OFF per §H; a stale active claim surviving retirement is the rot this pin catches)")
fi

rowtu="$(grep -F -- 'packages/test-utils' "$REPO_ROOT/docs/monorepo.md" 2>/dev/null | head -n 1)"
if [ -z "$rowtu" ]; then
	FAILURES+=("X4c-monorepo-row: the test-utils layout row is NOT found in docs/monorepo.md — haystack missing (precondition, named)")
elif printf '%s' "$rowtu" | grep -qF -- 'earned on second use'; then
	FAILURES+=("X4c-monorepo-row: NAMED RED — the test-utils row still carries its placeholder wording '(earned on second use)' (Task 4 rewrites it to the filled surface; final wording DEV-final, the placeholder exit is the pin)")
fi

summarize "tripwire retirement re-anchor (M2 selftest + M3 deletion/dangling/extractor + X4b/X4c docs rows; Story 2.6 AC3)"
